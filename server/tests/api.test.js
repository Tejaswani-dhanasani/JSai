import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import { schemesData } from '../data/schemesData.js';
import { evaluateEligibility } from '../utils/eligibilityEngine.js';
import { findMatchingSchemes, extractSearchTerms } from '../utils/schemeMatcher.js';
import { validateSchemeInput } from '../utils/schemeInput.js';
import { createApp } from '../app.js';

async function invokeApp(app, { method = 'GET', url = '/', body = null, headers = {} } = {}) {
  const payload = body !== null ? JSON.stringify(body) : null;
  const socket = new PassThrough();
  socket.remoteAddress = '127.0.0.1';

  const req = new http.IncomingMessage(socket);
  req.url = url;
  req.method = method;
  req.headers = {
    ...(payload !== null
      ? {
          'content-type': 'application/json',
          'content-length': String(Buffer.byteLength(payload)),
        }
      : {}),
    ...headers,
  };

  if (payload !== null) {
    req.push(payload);
  }
  req.push(null);

  return new Promise((resolve, reject) => {
    const res = new http.ServerResponse(req);
    const chunks = [];
    res.write = (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      const raw = Buffer.concat(chunks).toString('utf8');
      let json = null;
      try {
        json = raw ? JSON.parse(raw) : null;
      } catch {
        json = raw;
      }
      resolve({ status: res.statusCode, headers: res.getHeaders(), body: json });
    };
    app.handle(req, res, reject);
  });
}

test('schemesData contains 35 to 70 valid Andhra Pradesh & Central schemes', () => {
  assert.ok(schemesData.length >= 35 && schemesData.length <= 70, `Expected 35-70 schemes, got ${schemesData.length}`);
  for (const s of schemesData) {
    assert.ok(s.name, 'Scheme must have a name');
    assert.ok(s.category, 'Scheme must have a category');
    assert.ok(s.description, 'Scheme must have a description');
    assert.ok(s.benefit, 'Scheme must have a benefit');
    assert.ok(s.deliveredBy, 'Scheme must have deliveredBy');
    assert.ok(Array.isArray(s.eligibility) && s.eligibility.length > 0, 'Scheme must have eligibility rows');
    assert.ok(Array.isArray(s.documents) && s.documents.length > 0, 'Scheme must have documents');
    assert.ok(Array.isArray(s.ineligibility), 'Scheme must list ineligibility criteria');
    assert.ok(Array.isArray(s.steps) && s.steps.length > 0, 'Scheme must have application steps');
    assert.ok(s.officialLink.startsWith('https://'), `Invalid officialLink: ${s.officialLink}`);
    assert.ok(s.lastUpdated, 'Scheme must have lastUpdated');
    assert.ok(Array.isArray(s.categories) && s.categories.length > 0, 'Scheme must have target categories');
  }
});

test('requested central schemes have official links and matching categories', () => {
  const requestedSchemes = [
    ['Pradhan Mantri Jan Dhan Yojana (PMJDY)', 'Financial Inclusion', 'https://pmjdy.gov.in/'],
    ['Pradhan Mantri Mudra Yojana (PMMY)', 'Financial Inclusion', 'https://www.mudra.org.in/'],
    ['PM Vishwakarma (Traditional Artisans & Craftspeople)', 'Employment & Skill', 'https://pmvishwakarma.gov.in/'],
    ['PM Surya Ghar: Muft Bijli Yojana', 'Housing', 'https://pmsuryaghar.gov.in/'],
    ['Pradhan Mantri Awas Yojana (PMAY)', 'Housing', 'https://pmaymis.gov.in/'],
    ['Pradhan Mantri Kisan Samman Nidhi (PM-KISAN)', 'Agriculture', 'https://pmkisan.gov.in/'],
    ['Pradhan Mantri Jeevan Jyoti Bima Yojana (PMJJBY)', 'Financial Inclusion', 'https://jansuraksha.gov.in/'],
    ['Pradhan Mantri Suraksha Bima Yojana (PMSBY)', 'Financial Inclusion', 'https://jansuraksha.gov.in/'],
    ['Atal Pension Yojana (APY)', 'Welfare & Pensions', 'https://www.npscra.nsdl.co.in/'],
    ['PM Viksit Bharat Rozgar Yojana', 'Employment & Skill', 'https://pmvbry.epfindia.gov.in/'],
  ];

  for (const [name, category, url] of requestedSchemes) {
    const scheme = schemesData.find((item) => item.name === name);
    assert.ok(scheme, `Missing ${name}`);
    assert.equal(scheme.category, category);
    const links = [scheme.officialLink, ...(scheme.officialLinks || []).map((link) => link.url)];
    assert.ok(links.includes(url), `Missing official URL for ${name}`);
  }

  const talliki = schemesData.find((item) => item.name.includes('Talliki Vandanam'));
  assert.equal(talliki.officialLink, 'https://jnanabhumi.ap.gov.in/');

  const pmmvy = schemesData.find((item) => item.name.includes('Matru Vandana'));
  assert.equal(
    pmmvy.officialLink,
    'https://web.umang.gov.in/landing/scheme/detail/pradhan-mantri-matru-vandana-yojana_pmmvy.html'
  );
  assert.match(pmmvy.benefit, /₹5,000/);
  assert.match(pmmvy.benefit, /₹6,000/);

  const majorNames = [
    'PM Street Vendor’s AtmaNirbhar Nidhi (PM SVANidhi)',
    'Jal Jeevan Mission (JJM)',
    'PM-KUSUM',
    'PM Shram Yogi Maandhan (PM-SYM)',
    'PM Ujjwala Yojana',
    'PM Fasal Bima Yojana (PMFBY)',
    'Sukanya Samriddhi Yojana',
    'Prime Minister’s Employment Generation Programme (PMEGP)',
    'PM Kaushal Vikas Yojana (PMKVY)',
    'Swachh Bharat Mission',
    'Janani Suraksha Yojana (JSY)',
    'National Social Assistance Programme (NSAP)',
  ];
  for (const name of majorNames) {
    const scheme = schemesData.find((item) => item.name === name);
    assert.ok(scheme, `Missing major scheme: ${name}`);
    assert.ok(scheme.eligibility.length > 0, `Missing eligibility: ${name}`);
    assert.ok(scheme.documents.length > 0, `Missing documents: ${name}`);
    assert.ok(scheme.steps.length > 0, `Missing steps: ${name}`);
  }

  const apNames = [
    'Deepam 2.0',
    'Stree Shakti Scheme',
    'Zero Poverty – P4 Initiative',
    'JnanaBhumi Scholarships',
    'Vidya Mitra Kit',
    'NTR Vidya Lakshmi',
    'Videshi Vidya Deevena',
    'Bharati Scheme for Education',
    'Veda Vyasa Scheme',
    'NTR Jala Siri',
    'Matsyakara Sevalo – Matsyakara Bharosa',
    'D-Krishi',
    'Rural Employment – VB-G RAM G',
    'Stree Nidhi',
    'Pravasandhra Bheema',
    'Garuda Scheme',
    '108 Emergency Ambulance Services',
  ];
  for (const name of apNames) {
    const scheme = schemesData.find((item) => item.name === name);
    assert.ok(scheme, `Missing Andhra Pradesh scheme: ${name}`);
    assert.ok(scheme.eligibility.length > 0, `Missing eligibility: ${name}`);
  }

  const missionShakti = schemesData.find((item) => item.name.includes('Mission Shakti'));
  assert.equal(missionShakti.category, 'Women & Child');
  assert.equal(missionShakti.officialLink, 'https://wcd.gov.in/schemes/mission-shakti/');

  const missionVatsalya = schemesData.find((item) => item.name === 'Mission Vatsalya');
  assert.equal(missionVatsalya.category, 'Women & Child');
  assert.equal(missionVatsalya.officialLink, 'https://wcd.gov.in/schemes/mission-vatsalya/');

  const standUp = schemesData.find((item) => item.name.includes('Stand-Up India'));
  assert.equal(standUp.category, 'Financial Inclusion');
  assert.match(standUp.benefit, /March 31, 2031/);
  assert.equal(standUp.officialLink, 'https://www.standupmitra.in/');

  const igodNames = [
    'AI Assistant, Andhra Pradesh',
    'Andhra Pradesh Agentspace Portal',
    'Andhra Pradesh Farmer Registry',
    'Andhra Pradesh State Energy Conservation Mission',
    'Beneficiary Management, Andhra Pradesh',
    'BhuNaksha, Andhra Pradesh',
    'Citizen Services Online Portal, Andhra Pradesh',
    'D-Krishi – Aadhaar Enabled Seed Distribution',
    'eCabinet, Andhra Pradesh',
    'Integrated AYUSH Web Portal, Andhra Pradesh',
    'Paddy Procurement System, Andhra Pradesh',
    'Public Grievance Redressal System (PGRS), Andhra Pradesh',
    'Tirumala Tirupati Devasthanams',
    'Zero Poverty – P4 Initiative',
  ];
  for (const name of igodNames) {
    const scheme = schemesData.find((item) => item.name === name);
    assert.ok(scheme, `Missing IGOD Andhra Pradesh entry: ${name}`);
    assert.ok(scheme.officialLink.startsWith('https://'), `Missing official link: ${name}`);
  }

  const pmay = schemesData.find((item) => item.name.includes('PMAY'));
  assert.ok(pmay.officialLinks.some((link) => link.url === 'https://pmayg.nic.in/'));
  const viksitRozgar = schemesData.find((item) => item.name === 'PM Viksit Bharat Rozgar Yojana');
  assert.ok(viksitRozgar.officialLinks.some((link) => link.url === 'https://pmvbry.labour.gov.in/'));
});

test('evaluateEligibility marks low-income Farmer eligible for Annadata Sukhibhava and ineligible for high income', () => {
  const withIds = schemesData.map((s, idx) => ({ ...s, _id: `id-${idx}` }));

  const lowIncomeFarmer = evaluateEligibility(withIds, { income: 180000, category: 'Farmer' });
  const annadataPass = lowIncomeFarmer.find((r) => r.name.includes('Annadata'));
  assert.equal(annadataPass.eligible, true);
  assert.ok(annadataPass.reasons.some((r) => r.includes('within')));

  const highIncomeFarmer = evaluateEligibility(withIds, { income: 600000, category: 'Farmer' });
  const annadataFail = highIncomeFarmer.find((r) => r.name.includes('Annadata'));
  assert.equal(annadataFail.eligible, false);
  assert.ok(annadataFail.reasons.some((r) => r.includes('exceeds')));
});

test('evaluateEligibility rejects mismatched category with clear reason', () => {
  const withIds = schemesData.map((s, idx) => ({ ...s, _id: `id-${idx}` }));
  const results = evaluateEligibility(withIds, { income: 100000, category: 'Student' });
  const pension = results.find((r) => r.name.includes('NTR Bharosa'));
  assert.equal(pension.eligible, false);
  assert.ok(pension.reasons.some((r) => r.includes('does not include "Student"')));
});

test('findMatchingSchemes matches both English and Telugu citizen queries', () => {
  const enMatches = findMatchingSchemes(schemesData, 'farmer income support annadata');
  assert.ok(enMatches.length > 0);
  assert.ok(enMatches[0].name.includes('Annadata'));

  const teTerms = extractSearchTerms('రైతు పథకం వివరాలు');
  assert.ok(teTerms.includes('farmer'));
  const teMatches = findMatchingSchemes(schemesData, 'తల్లికి వందనం విద్యార్థి పథకం');
  assert.ok(teMatches.length > 0);
  assert.ok(teMatches.some((s) => s.name.includes('Talliki Vandanam')));
});

test('Express app health endpoint and 404/validation handlers work', async () => {
  const app = createApp();

  const healthRes = await invokeApp(app, { method: 'GET', url: '/api/health' });
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.body.status, 'ok');

  const notFoundRes = await invokeApp(app, { method: 'GET', url: '/api/unknown-route' });
  assert.equal(notFoundRes.status, 404);
  assert.ok(notFoundRes.body.error);

  const badIdRes = await invokeApp(app, { method: 'GET', url: '/api/schemes/not-a-valid-id' });
  assert.equal(badIdRes.status, 400);
  assert.ok(badIdRes.body.error);

  const badEligRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/eligibility',
    body: { income: -100, category: 'Farmer' },
  });

  test('scheme creation requires a configured admin secret and validates source-backed data', async () => {
    const previousSecret = process.env.ADMIN_SCHEME_SECRET;
    const app = createApp();
    try {
      delete process.env.ADMIN_SCHEME_SECRET;
      const disabledStatus = await invokeApp(app, {
        method: 'GET',
        url: '/api/schemes/admin/status',
      });
      assert.equal(disabledStatus.status, 200);
      assert.equal(disabledStatus.body.enabled, false);
      const disabled = await invokeApp(app, {
        method: 'POST',
        url: '/api/schemes',
        body: {},
      });
      assert.equal(disabled.status, 503);

      process.env.ADMIN_SCHEME_SECRET = 'test-secret-with-at-least-32-characters';
      const enabledStatus = await invokeApp(app, {
        method: 'GET',
        url: '/api/schemes/admin/status',
      });
      assert.equal(enabledStatus.body.enabled, true);
      const unauthorized = await invokeApp(app, {
        method: 'POST',
        url: '/api/schemes',
        headers: { 'x-admin-key': 'wrong-secret' },
        body: {},
      });
      assert.equal(unauthorized.status, 401);

      const invalid = await invokeApp(app, {
        method: 'POST',
        url: '/api/schemes',
        headers: { 'x-admin-key': process.env.ADMIN_SCHEME_SECRET },
        body: {},
      });
      assert.equal(invalid.status, 400);
      assert.match(invalid.body.error, /Scheme name is required/);

      const validData = validateSchemeInput({
        name: 'Test Public Scheme',
        category: 'Education',
        description: 'A source-backed description.',
        benefit: 'A source-backed benefit.',
        deliveredBy: 'Department of Education',
        eligibility: [{ criteria: 'Age', condition: 'As stated on the official page.' }],
        documents: ['Identity proof'],
        ineligibility: [],
        steps: ['Apply through the official portal.'],
        officialLinks: ['https://education.gov.in/scheme'],
        sources: ['https://education.gov.in/guidelines'],
        categories: ['Student'],
        confirmedOfficialSources: true,
      });
      assert.equal(validData.officialLink, 'https://education.gov.in/scheme');
      assert.equal(validData.sources[0].url, 'https://education.gov.in/guidelines');

      assert.throws(
        () =>
          validateSchemeInput({
            name: 'Unsafe Scheme',
            category: 'Education',
            description: 'A source-backed description.',
            benefit: 'A source-backed benefit.',
            deliveredBy: 'Department of Education',
            eligibility: [{ criteria: 'Age', condition: 'As stated on the official page.' }],
            documents: ['Identity proof'],
            ineligibility: [],
            steps: ['Apply through the official portal.'],
            officialLinks: ['https://example.com/scheme'],
            sources: ['https://example.com/guidelines'],
            categories: ['Student'],
            confirmedOfficialSources: true,
          }),
        /official government host/
      );
    } finally {
      if (previousSecret === undefined) delete process.env.ADMIN_SCHEME_SECRET;
      else process.env.ADMIN_SCHEME_SECRET = previousSecret;
    }
  });
  assert.equal(badEligRes.status, 400);

  const emptyChatRes = await invokeApp(app, {
    method: 'POST',
    url: '/api/chat',
    body: { message: '   ', lang: 'en' },
  });
  assert.equal(emptyChatRes.status, 400);
});
