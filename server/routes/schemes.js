import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import mongoose from 'mongoose';
import Scheme from '../models/Scheme.js';
import { validateSchemeInput, validateSchemeTranslations } from '../utils/schemeInput.js';
import { publishSchemeUpdate, subscribeToSchemeUpdates } from '../utils/liveUpdates.js';

const router = express.Router();

function requireAdminKey(req, res, next) {
  const configuredSecret = process.env.ADMIN_SCHEME_SECRET || '';
  if (configuredSecret.length < 32) {
    return res.status(503).json({
      error: 'Scheme management requires an ADMIN_SCHEME_SECRET of at least 32 characters.',
    });
  }

  const providedBuffer = Buffer.from(req.get('x-admin-key') || '');
  const configuredBuffer = Buffer.from(configuredSecret);
  if (
    providedBuffer.length !== configuredBuffer.length ||
    !timingSafeEqual(providedBuffer, configuredBuffer)
  ) {
    return res.status(401).json({ error: 'Admin key is invalid.' });
  }
  return next();
}

router.get('/updates', (_req, res) => {
  res.status(200).set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();
  res.write('retry: 5000\n\n');

  const unsubscribe = subscribeToSchemeUpdates(res);
  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(': keep-alive\n\n');
  }, 25000);

  res.on('close', () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
});

router.get('/admin/status', (_req, res) => {
  res.json({ enabled: (process.env.ADMIN_SCHEME_SECRET || '').length >= 32 });
});

router.get('/admin/translations', requireAdminKey, async (_req, res, next) => {
  try {
    const drafts = await Scheme.find({ translationStatus: 'draft', translations: { $exists: true } })
      .select('name translations translationStatus')
      .sort({ name: 1 })
      .limit(100)
      .lean();
    res.json(drafts);
  } catch (error) {
    next(error);
  }
});

router.patch('/admin/translations/:id', requireAdminKey, async (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ error: 'Invalid scheme ID format.' });
  }
  let translations;
  try {
    translations = validateSchemeTranslations(req.body?.translations);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
  try {
    const scheme = await Scheme.findById(req.params.id);
    if (!scheme) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }

    for (const language of ['te', 'hi']) {
      for (const field of ['eligibility', 'documents', 'ineligibility', 'steps']) {
        if (translations[language][field].length !== scheme[field].length) {
          return res.status(400).json({
            error: `${language} ${field} must have the same number of entries as the English scheme details.`,
          });
        }
      }
    }
    scheme.translations = translations;
    scheme.translationStatus = 'reviewed';
    await scheme.save();
    publishSchemeUpdate(scheme);
    res.json(scheme);
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAdminKey, async (req, res, next) => {
  let schemeInput;
  try {
    schemeInput = validateSchemeInput(req.body);
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }

  try {
    const duplicate = await Scheme.exists({
      name: { $regex: new RegExp(`^${escapeRegex(schemeInput.name)}$`, 'i') },
    });
    if (duplicate) {
      return res.status(409).json({ error: 'A scheme with this name already exists.' });
    }
    const scheme = await Scheme.create(schemeInput);
    publishSchemeUpdate(scheme);
    res.status(201).json(scheme);
  } catch (err) {
    next(err);
  }
});

// GET /api/schemes?search=&category=
router.get('/', async (req, res, next) => {
  try {
    const { search = '', category = '', level = '' } = req.query;
    const lang = ['te', 'hi'].includes(req.query.lang) ? req.query.lang : null;
    const filter = {};

    if (category && category.trim() !== '' && category.trim().toLowerCase() !== 'all') {
      filter.category = { $regex: new RegExp(`^${escapeRegex(category.trim())}$`, 'i') };
    }

    if (level === 'Central' || level === 'State') {
      filter.level = level;
    }

    if (search && search.trim() !== '') {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: regex },
        { category: regex },
        { description: regex },
        { benefit: regex },
        { deliveredBy: regex },
        { officialLink: regex },
        { categories: regex },
        { source: regex },
        { sourceSlug: regex },
        { level: regex },
        { sourceCategories: regex },
        { tags: regex },
        { applicationText: regex },
        { 'eligibility.criteria': regex },
        { 'eligibility.condition': regex },
        { documents: regex },
        { 'officialLinks.label': regex },
        { 'officialLinks.url': regex },
        { 'sources.label': regex },
        { 'sources.url': regex },
      ];
      if (lang) {
        filter.$or.push(
          ...[
            'name',
            'description',
            'benefit',
            'deliveredBy',
            'eligibility.criteria',
            'eligibility.condition',
            'documents',
            'ineligibility',
            'steps',
          ].map((field) => ({ [`translations.${lang}.${field}`]: regex }))
        );
      }
    }

    const hasPagination = req.query.limit !== undefined || req.query.page !== undefined;
    const sort = req.query.sort === 'recent' ? { createdAt: -1, name: 1 } : { category: 1, name: 1 };
    if (hasPagination) {
      const requestedPage = Number.parseInt(req.query.page, 10);
      const requestedLimit = Number.parseInt(req.query.limit, 10);
      const page = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
      const limit = Number.isInteger(requestedLimit)
        ? Math.min(Math.max(requestedLimit, 1), 30)
        : 12;
      const total = await Scheme.countDocuments(filter);
      const pages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(page, pages);
      const schemes = await Scheme.find(filter)
        .sort(sort)
        .skip((safePage - 1) * limit)
        .limit(limit)
        .lean();
      return res.json({
        items: schemes,
        total,
        page: safePage,
        limit,
        pages,
      });
    }

    const schemes = await Scheme.find(filter).sort(sort).lean();
    res.json(schemes);
  } catch (err) {
    next(err);
  }
});

// GET /api/schemes/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid scheme ID format.' });
    }

    const scheme = await Scheme.findById(id).lean();
    if (!scheme) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }

    res.json(scheme);
  } catch (err) {
    next(err);
  }
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default router;
