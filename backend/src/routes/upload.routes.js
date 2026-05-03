const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getPresignedUrl } = require('../controllers/uploadController');

// All upload routes require authentication
router.use(protect);

router.post('/presign', getPresignedUrl);

module.exports = router;
