const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

const {
  submitReview, getActivityReviews, getEventReviews, voteHelpful,
  respondToReview, getAllReviews, moderateReview, deleteReview,
} = require('../controllers/reviewController');

// Public
router.get('/activity/:activityId', getActivityReviews);
router.get('/event/:eventId', getEventReviews);

// Authenticated
router.post('/', protect, authorize('tourist'), submitReview);
router.post('/:id/helpful', protect, voteHelpful);
router.post('/:id/respond', protect, authorize('provider'), respondToReview);

// Admin
router.get('/admin/all', protect, authorize('admin'), getAllReviews);
router.put('/admin/:id/moderate', protect, authorize('admin'), moderateReview);
router.delete('/admin/:id', protect, authorize('admin'), deleteReview);

module.exports = router;
