const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');


const {
  createActivity, getActivities, getActivity, updateActivity,
  deleteActivity, getProviderActivities, uploadImages,
  getNearbyActivities, moderateActivity,
} = require('../controllers/activityController');

// ─── Public ───────────────────────────────────────────────────────────────────
router.get('/', getActivities);
router.get('/nearby', getNearbyActivities);
router.get('/:id', getActivity);

// ─── Provider ─────────────────────────────────────────────────────────────────
router.post('/', protect, authorize('provider', 'admin'), createActivity);
router.put('/:id', protect, authorize('provider', 'admin'), updateActivity);
router.delete('/:id', protect, authorize('provider', 'admin'), deleteActivity);
router.get('/provider/me', protect, authorize('provider', 'admin'), getProviderActivities);
router.post('/:id/upload-images', protect, authorize('provider', 'admin'), uploadImages);

// ─── Admin ────────────────────────────────────────────────────────────────────
router.put('/:id/moderate', protect, authorize('admin'), moderateActivity);

module.exports = router;
