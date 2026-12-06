import express from 'express';
import Scheme from '../models/Scheme.js';
import Stat from '../models/Stat.js';

const router = express.Router();

// GET /api/stats -> { totalSchemes, totalCategories, questionsAnswered }
router.get('/', async (req, res, next) => {
  try {
    const [totalSchemes, categories, statDoc] = await Promise.all([
      Scheme.countDocuments(),
      Scheme.distinct('category'),
      Stat.findOne({ key: 'global' }).lean(),
    ]);

    res.json({
      totalSchemes,
      totalCategories: categories.length,
      questionsAnswered: statDoc?.questionsAnswered ?? 0,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
