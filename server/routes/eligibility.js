import express from 'express';
import Scheme from '../models/Scheme.js';
import { evaluateEligibility } from '../utils/eligibilityEngine.js';

const router = express.Router();

// POST /api/eligibility -> body { income, category, ... } -> per scheme { eligible, reasons[] }
router.post('/', async (req, res, next) => {
  try {
    const { income, category, age, occupation } = req.body ?? {};

    if (income === undefined || income === null || income === '' || Number.isNaN(Number(income)) || Number(income) < 0) {
      return res.status(400).json({
        error: 'Please provide a valid non-negative annual income.',
      });
    }

    const schemes = await Scheme.find({}).sort({ category: 1, name: 1 }).lean();
    const results = evaluateEligibility(schemes, {
      income: Number(income),
      category: typeof category === 'string' ? category : '',
      age,
      occupation,
    });

    res.json(results);
  } catch (err) {
    next(err);
  }
});

export default router;
