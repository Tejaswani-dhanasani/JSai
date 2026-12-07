import express from 'express';
import Scheme from '../models/Scheme.js';
import Stat from '../models/Stat.js';

const router = express.Router();

// GET /api/stats -> { totalSchemes, totalCategories, questionsAnswered }
router.get('/', async (req, res, next) => {
  try {
    const [totalSchemes, categoryCounts, levelCounts, statDoc] = await Promise.all([
      Scheme.countDocuments(),
      Scheme.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Scheme.aggregate([
        { $group: { _id: '$level', count: { $sum: 1 } } },
      ]),
      Stat.findOne({ key: 'global' }).lean(),
    ]);
    const levels = Object.fromEntries(levelCounts.map(({ _id, count }) => [_id || 'Unclassified', count]));

    res.json({
      totalSchemes,
      totalCategories: categoryCounts.length,
      centralSchemes: levels.Central ?? 0,
      stateSchemes: levels.State ?? 0,
      unclassifiedSchemes: levels.Unclassified ?? 0,
      categoryCounts: categoryCounts.map(({ _id, count }) => ({
        category: _id,
        count,
      })),
      questionsAnswered: statDoc?.questionsAnswered ?? 0,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
