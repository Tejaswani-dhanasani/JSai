import express from 'express';
import Scheme from '../models/Scheme.js';
import { BENEFICIARY_CATEGORIES } from '../utils/schemeInput.js';
import { evaluateEligibility } from '../utils/eligibilityEngine.js';

const router = express.Router();

const errorMessages = {
  en: {
    income: 'Please provide a valid non-negative annual income.',
    category: 'Please choose a specific supported citizen category.',
    age: 'Age must be a whole number between 0 and 120.',
    occupation: 'Occupation must be text.',
  },
  te: {
    income: 'దయచేసి చెల్లుబాటు అయ్యే సున్నా లేదా అంతకంటే ఎక్కువ వార్షిక ఆదాయాన్ని నమోదు చేయండి.',
    category: 'దయచేసి అందుబాటులో ఉన్న నిర్దిష్ట పౌర వర్గాన్ని ఎంచుకోండి.',
    age: 'వయస్సు 0 నుండి 120 మధ్య పూర్తి సంఖ్యగా ఉండాలి.',
    occupation: 'వృత్తి వివరాలు వచనంగా ఉండాలి.',
  },
  hi: {
    income: 'कृपया शून्य या उससे अधिक की मान्य वार्षिक आय दर्ज करें।',
    category: 'कृपया उपलब्ध नागरिक श्रेणियों में से एक चुनें।',
    age: 'आयु 0 से 120 के बीच पूर्ण संख्या होनी चाहिए।',
    occupation: 'व्यवसाय का विवरण पाठ होना चाहिए।',
  },
};

// POST /api/eligibility -> body { income, category, ... } -> per scheme { eligible, reasons[] }
router.post('/', async (req, res, next) => {
  try {
    const { income, category, age, occupation } = req.body ?? {};
    const lang = ['te', 'hi'].includes(req.body?.lang) ? req.body.lang : 'en';
    const messages = errorMessages[lang];

    if (
      income === undefined ||
      income === null ||
      income === '' ||
      !Number.isFinite(Number(income)) ||
      Number(income) < 0
    ) {
      return res.status(400).json({
        error: messages.income,
      });
    }

    if (
      typeof category !== 'string' ||
      !BENEFICIARY_CATEGORIES.includes(category) ||
      category === 'All'
    ) {
      return res.status(400).json({
        error: messages.category,
      });
    }

    if (
      age !== undefined &&
      age !== null &&
      age !== '' &&
      (!Number.isInteger(Number(age)) || Number(age) < 0 || Number(age) > 120)
    ) {
      return res.status(400).json({ error: messages.age });
    }

    if (occupation !== undefined && typeof occupation !== 'string') {
      return res.status(400).json({ error: messages.occupation });
    }

    const schemes = await Scheme.find({}).sort({ category: 1, name: 1 }).lean();
    const results = evaluateEligibility(schemes, {
      income: Number(income),
      category: typeof category === 'string' ? category : '',
      age,
      occupation,
      lang,
    });

    res.json(results);
  } catch (err) {
    next(err);
  }
});

export default router;
