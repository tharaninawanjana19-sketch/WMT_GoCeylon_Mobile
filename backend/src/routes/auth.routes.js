const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');


const {
  register, login, logout, getMe, updateProfile,
  changePassword, forgotPassword, resetPassword, verifyEmail, uploadAvatar,
} = require('../controllers/authController');

// ─── Public ───────────────────────────────────────────────────────────────────
router.post(
  '/register',
  [
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters'),
    body('role').optional().isIn(['tourist', 'provider']).withMessage('Invalid role'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:token', resetPassword);
router.get('/verify-email/:token', verifyEmail);

// ─── Protected ────────────────────────────────────────────────────────────────
router.use(protect);

router.get('/logout', logout);
router.get('/me', getMe);

router.put('/update-profile', updateProfile);
router.put('/change-password', changePassword);
router.put('/upload-avatar', uploadAvatar);

module.exports = router;
