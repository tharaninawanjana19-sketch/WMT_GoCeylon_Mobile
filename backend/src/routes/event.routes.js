const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');


const {
  createEvent, getEvents, getEvent, updateEvent, deleteEvent,
  getProviderEvents, uploadImages, getNearbyEvents, getCategories, createCategory,
} = require('../controllers/eventController');

// ─── Categories ───────────────────────────────────────────────────────────────
router.get('/categories', getCategories);
router.post('/categories', protect, authorize('admin'), createCategory);

// ─── Public ───────────────────────────────────────────────────────────────────
router.get('/', getEvents);
router.get('/nearby', getNearbyEvents);
router.get('/:id', getEvent);

// ─── Provider ─────────────────────────────────────────────────────────────────
router.post('/', protect, authorize('provider', 'admin'), createEvent);
router.put('/:id', protect, authorize('provider', 'admin'), updateEvent);
router.delete('/:id', protect, authorize('provider', 'admin'), deleteEvent);
router.get('/provider/me', protect, authorize('provider', 'admin'), getProviderEvents);
router.post('/:id/upload-images', protect, authorize('provider', 'admin'), uploadImages);

module.exports = router;
