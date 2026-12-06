import express from 'express';
import { timingSafeEqual } from 'node:crypto';
import mongoose from 'mongoose';
import Scheme from '../models/Scheme.js';
import { validateSchemeInput } from '../utils/schemeInput.js';

const router = express.Router();

router.get('/admin/status', (_req, res) => {
  res.json({ enabled: (process.env.ADMIN_SCHEME_SECRET || '').length >= 32 });
});

router.post('/', async (req, res, next) => {
  const configuredSecret = process.env.ADMIN_SCHEME_SECRET || '';
  if (configuredSecret.length < 32) {
    return res.status(503).json({
      error: 'Scheme management requires an ADMIN_SCHEME_SECRET of at least 32 characters.',
    });
  }

  const providedSecret = req.get('x-admin-key') || '';
  const providedBuffer = Buffer.from(providedSecret);
  const configuredBuffer = Buffer.from(configuredSecret);
  if (
    providedBuffer.length !== configuredBuffer.length ||
    !timingSafeEqual(providedBuffer, configuredBuffer)
  ) {
    return res.status(401).json({ error: 'Admin key is invalid.' });
  }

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
    res.status(201).json(scheme);
  } catch (err) {
    next(err);
  }
});

// GET /api/schemes?search=&category=
router.get('/', async (req, res, next) => {
  try {
    const { search = '', category = '' } = req.query;
    const filter = {};

    if (category && category.trim() !== '' && category.trim().toLowerCase() !== 'all') {
      filter.category = { $regex: new RegExp(`^${escapeRegex(category.trim())}$`, 'i') };
    }

    if (search && search.trim() !== '') {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: regex },
        { category: regex },
        { description: regex },
        { benefit: regex },
        { deliveredBy: regex },
        { categories: regex },
      ];
    }

    const schemes = await Scheme.find(filter).sort({ category: 1, name: 1 }).lean();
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
