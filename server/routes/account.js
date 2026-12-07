import express from 'express';
import mongoose from 'mongoose';
import Scheme from '../models/Scheme.js';
import User from '../models/User.js';
import { requireUser } from './auth.js';

const router = express.Router();
const APPLICATION_STATUSES = new Set([
  'planning',
  'applied',
  'under_review',
  'approved',
  'rejected',
  'completed',
]);

router.use(requireUser);

router.get('/dashboard', async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('name email mobileNumber savedSchemes applications')
      .populate('savedSchemes')
      .populate('applications.scheme')
      .lean();
    if (!user) return res.status(401).json({ error: 'Please sign in to continue.' });

    const savedSchemes = user.savedSchemes.filter(Boolean);
    const applications = user.applications
      .filter((application) => application.scheme)
      .map((application) => ({
        id: application._id.toString(),
        scheme: application.scheme,
        status: application.status,
        referenceNumber: application.referenceNumber,
        notes: application.notes,
        updatedAt: application.updatedAt,
      }));

    return res.json({
      user: {
        id: req.user._id.toString(),
        name: user.name || '',
        email: user.email || '',
        mobileNumber: user.mobileNumber || '',
      },
      savedSchemes,
      applications,
    });
  } catch (error) {
    return next(error);
  }
});

router.put('/saved-schemes/:schemeId', async (req, res, next) => {
  const { schemeId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(schemeId)) {
    return res.status(400).json({ error: 'Invalid scheme ID format.' });
  }

  try {
    if (!(await Scheme.exists({ _id: schemeId }))) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }
    await User.updateOne({ _id: req.user._id }, { $addToSet: { savedSchemes: schemeId } });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

router.delete('/saved-schemes/:schemeId', async (req, res, next) => {
  const { schemeId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(schemeId)) {
    return res.status(400).json({ error: 'Invalid scheme ID format.' });
  }

  try {
    await User.updateOne({ _id: req.user._id }, { $pull: { savedSchemes: schemeId } });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

router.put('/applications/:schemeId', async (req, res, next) => {
  const { schemeId } = req.params;
  const { status, referenceNumber = '', notes = '' } = req.body || {};
  if (!mongoose.Types.ObjectId.isValid(schemeId)) {
    return res.status(400).json({ error: 'Invalid scheme ID format.' });
  }
  if (!APPLICATION_STATUSES.has(status)) {
    return res.status(400).json({ error: 'Choose a valid application status.' });
  }
  if (
    typeof referenceNumber !== 'string' ||
    referenceNumber.length > 100 ||
    typeof notes !== 'string' ||
    notes.length > 1000
  ) {
    return res.status(400).json({ error: 'Reference numbers must be at most 100 characters and notes at most 1,000 characters.' });
  }

  try {
    if (!(await Scheme.exists({ _id: schemeId }))) {
      return res.status(404).json({ error: 'Scheme not found.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(401).json({ error: 'Please sign in to continue.' });
    const application = user.applications.find((item) => item.scheme.toString() === schemeId);
    if (application) {
      application.status = status;
      application.referenceNumber = referenceNumber.trim();
      application.notes = notes.trim();
      application.updatedAt = new Date();
    } else {
      user.applications.push({
        scheme: schemeId,
        status,
        referenceNumber: referenceNumber.trim(),
        notes: notes.trim(),
        updatedAt: new Date(),
      });
    }
    await user.save();
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
});

router.delete('/applications/:schemeId', async (req, res, next) => {
  const { schemeId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(schemeId)) {
    return res.status(400).json({ error: 'Invalid scheme ID format.' });
  }

  try {
    await User.updateOne(
      { _id: req.user._id },
      { $pull: { applications: { scheme: schemeId } } }
    );
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
});

export default router;
