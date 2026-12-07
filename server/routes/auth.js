import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import express from 'express';
import User from '../models/User.js';
import UserSession from '../models/UserSession.js';

const router = express.Router();
const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = 'janaseva_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const AUTH_WINDOW_MS = 15 * 60 * 1000;
const AUTH_MAX_ATTEMPTS = 10;
const attemptsByIp = new Map();
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENDER_OPTIONS = new Set(['male', 'female', 'non_binary', 'other', 'prefer_not_to_say']);
let missingUserPasswordHash;

export function normalizeMobileNumber(value) {
  if (typeof value !== 'string') return '';
  let mobileNumber = value.trim().replace(/[\s().-]/g, '');
  if (mobileNumber.startsWith('+91')) mobileNumber = mobileNumber.slice(3);
  else if (mobileNumber.startsWith('91') && mobileNumber.length === 12) mobileNumber = mobileNumber.slice(2);
  else if (mobileNumber.startsWith('0') && mobileNumber.length === 11) mobileNumber = mobileNumber.slice(1);
  return /^[6-9]\d{9}$/.test(mobileNumber) ? mobileNumber : '';
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64, {
    N: 16384,
    r: 8,
    p: 1,
    maxmem: 64 * 1024 * 1024,
  });
  return `${salt.toString('hex')}:${Buffer.from(hash).toString('hex')}`;
}

export async function verifyPassword(password, storedHash) {
  const [saltHex, hashHex, ...extra] = String(storedHash || '').split(':');
  if (extra.length || !/^[a-f0-9]{32}$/i.test(saltHex || '') || !/^[a-f0-9]{128}$/i.test(hashHex || '')) {
    return false;
  }
  const expected = Buffer.from(hashHex, 'hex');
  const actual = Buffer.from(
    await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length, {
      N: 16384,
      r: 8,
      p: 1,
      maxmem: 64 * 1024 * 1024,
    })
  );
  return timingSafeEqual(actual, expected);
}

function getSessionToken(req) {
  const cookie = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie ? cookie.slice(SESSION_COOKIE.length + 1) : '';
}

function tokenDigest(token) {
  return createHash('sha256').update(token).digest('hex');
}

function setSessionCookie(res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure}`
  );
}

function clearSessionCookie(res) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`
  );
}

function limitAuthAttempts(req, res, next) {
  const now = Date.now();
  for (const [ip, record] of attemptsByIp) {
    if (record.expiresAt <= now) attemptsByIp.delete(ip);
  }

  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const record = attemptsByIp.get(ip);
  if (record && record.count >= AUTH_MAX_ATTEMPTS && record.expiresAt > now) {
    return res.status(429).json({ error: 'Too many sign-in attempts. Please try again in 15 minutes.' });
  }

  req.authAttemptIp = ip;
  return next();
}

function recordAuthFailure(req) {
  const ip = req.authAttemptIp || req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const record = attemptsByIp.get(ip);
  attemptsByIp.set(ip, {
    count: record?.expiresAt > now ? record.count + 1 : 1,
    expiresAt: record?.expiresAt > now ? record.expiresAt : now + AUTH_WINDOW_MS,
  });
}

function clearAuthFailures(req) {
  attemptsByIp.delete(req.authAttemptIp || req.ip || req.socket.remoteAddress || 'unknown');
}

async function getMissingUserPasswordHash() {
  if (!missingUserPasswordHash) {
    missingUserPasswordHash = hashPassword(randomBytes(32).toString('hex'));
  }
  return missingUserPasswordHash;
}

async function createSession(user, res) {
  const token = randomBytes(32).toString('base64url');
  await UserSession.create({
    user: user._id,
    tokenHash: tokenDigest(token),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  setSessionCookie(res, token);
}

export async function requireUser(req, res, next) {
  const token = getSessionToken(req);
  if (!token) return res.status(401).json({ error: 'Please sign in to continue.' });

  try {
    const session = await UserSession.findOne({
      tokenHash: tokenDigest(token),
      expiresAt: { $gt: new Date() },
    }).populate('user', 'name email mobileNumber createdAt');
    if (!session?.user) {
      clearSessionCookie(res);
      return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    }

    req.user = session.user;
    req.userSession = session;
    return next();
  } catch (error) {
    return next(error);
  }
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name || '',
    email: user.email || '',
    mobileNumber: user.mobileNumber || '',
    createdAt: user.createdAt,
  };
}

router.post('/register', limitAuthAttempts, async (req, res, next) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const state = typeof req.body?.state === 'string' ? req.body.state.trim() : '';
  const district = typeof req.body?.district === 'string' ? req.body.district.trim() : '';
  const mandal = typeof req.body?.mandal === 'string' ? req.body.mandal.trim() : '';
  const village = typeof req.body?.village === 'string' ? req.body.village.trim() : '';
  const mobileInput = typeof req.body?.mobileNumber === 'string' ? req.body.mobileNumber : '';
  const mobileNumber = normalizeMobileNumber(mobileInput);
  const gender = typeof req.body?.gender === 'string' ? req.body.gender : '';
  const age = Number(req.body?.age);
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

  if (![name, state, district, mandal, village].every((value) => value.length > 0 && value.length <= 100)) {
    recordAuthFailure(req);
    return res.status(400).json({ error: 'Enter your name, state, district, mandal, and village (up to 100 characters each).' });
  }
  if (!mobileNumber) {
    recordAuthFailure(req);
    return res.status(400).json({ error: 'Enter a valid Indian mobile number.' });
  }
  if (!GENDER_OPTIONS.has(gender)) {
    recordAuthFailure(req);
    return res.status(400).json({ error: 'Choose a valid gender option.' });
  }
  if (!Number.isInteger(age) || age < 1 || age > 120) {
    recordAuthFailure(req);
    return res.status(400).json({ error: 'Enter an age between 1 and 120.' });
  }
  if (email && (!EMAIL_PATTERN.test(email) || email.length > 254)) {
    recordAuthFailure(req);
    return res.status(400).json({ error: 'Enter a valid email address or leave it blank.' });
  }
  if (password.length < 10 || password.length > 128) {
    recordAuthFailure(req);
    return res.status(400).json({ error: 'Password must be between 10 and 128 characters.' });
  }
  if (password !== confirmPassword) {
    recordAuthFailure(req);
    return res.status(400).json({ error: 'Passwords do not match.' });
  }

  try {
    const user = await User.create({
      name,
      state,
      district,
      mandal,
      village,
      mobileNumber,
      gender,
      age,
      ...(email ? { email } : {}),
      passwordHash: await hashPassword(password),
    });
    await createSession(user, res);
    clearAuthFailures(req);
    return res.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) {
      recordAuthFailure(req);
      const duplicateField = error.keyPattern?.mobileNumber ? 'mobile number' : 'email';
      return res.status(409).json({ error: `An account with this ${duplicateField} already exists.` });
    }
    return next(error);
  }
});

router.post('/login', limitAuthAttempts, async (req, res, next) => {
  const identifierValue = typeof req.body?.identifier === 'string'
    ? req.body.identifier
    : typeof req.body?.email === 'string'
      ? req.body.email
      : '';
  const identifier = identifierValue.trim();
  const email = EMAIL_PATTERN.test(identifier) && identifier.length <= 254
    ? identifier.toLowerCase()
    : '';
  const mobileNumber = normalizeMobileNumber(identifier);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if ((!email && !mobileNumber) || password.length > 128) {
    recordAuthFailure(req);
    return res.status(401).json({ error: 'Registered mobile number/email or password is incorrect.' });
  }

  try {
    const user = await User.findOne(email ? { email } : { mobileNumber }).select('+passwordHash');
    const candidateHash = user?.passwordHash || await getMissingUserPasswordHash();
    const valid = await verifyPassword(password, candidateHash);
    if (!user || !valid) {
      recordAuthFailure(req);
      return res.status(401).json({ error: 'Registered mobile number/email or password is incorrect.' });
    }

    await createSession(user, res);
    clearAuthFailures(req);
    return res.json({ user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', async (req, res, next) => {
  const token = getSessionToken(req);
  if (!token) return res.json({ user: null });

  try {
    const session = await UserSession.findOne({
      tokenHash: tokenDigest(token),
      expiresAt: { $gt: new Date() },
    }).populate('user', 'name email mobileNumber createdAt');
    if (!session?.user) {
      clearSessionCookie(res);
      return res.json({ user: null });
    }
    return res.json({ user: publicUser(session.user) });
  } catch (error) {
    return next(error);
  }
});

router.post('/logout', async (req, res, next) => {
  const token = getSessionToken(req);
  try {
    if (token) await UserSession.deleteOne({ tokenHash: tokenDigest(token) });
    clearSessionCookie(res);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

export default router;
