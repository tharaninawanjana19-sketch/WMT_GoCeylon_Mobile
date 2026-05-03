const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

const {
  applyForVerification, getMyApplication, uploadDocument,
  getAllApplications, reviewApplication,
} = require('../controllers/providerController');

// Provider routes
router.post('/apply', protect, authorize('tourist', 'provider'), applyForVerification);
router.get('/my-application', protect, applyForVerification);
router.post('/upload-document', protect, uploadDocument);

// Admin routes
router.get('/admin/all', protect, authorize('admin'), getAllApplications);
router.put('/admin/:id/review', protect, authorize('admin'), reviewApplication);

module.exports = router;
