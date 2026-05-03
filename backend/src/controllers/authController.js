const crypto = require('crypto');
const User = require('../models/User');
const ProviderVerification = require('../models/ProviderVerification');
const { Preference } = require('../models/Misc');
const asyncHandler = require('../middleware/asyncHandler');
const sendEmail = require('../config/email');
const { sendResponse } = require('../utils/helpers');

// ─── Helper: Send token response ─────────────────────────────────────────────
const sendTokenResponse = (user, statusCode, res, message = 'Success') => {
  const token = user.getSignedJwtToken();
  const options = {
    expires: new Date(
      Date.now() + (parseInt(process.env.JWT_COOKIE_EXPIRE) || 7) * 24 * 60 * 60 * 1000
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
  };

  const userObj = user.toObject();
  delete userObj.password;

  res
    .status(statusCode)
    .cookie('token', token, options)
    .json({ success: true, message, token, user: userObj });
};

// ─── @route  POST /api/v1/auth/register ──────────────────────────────────────
exports.register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, role, phone, nationality } = req.body;

  if (role === 'admin') {
    return sendResponse(res, 403, false, 'Cannot register as admin directly.');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return sendResponse(res, 400, false, 'Email is already registered.');
  }

  const user = await User.create({
    firstName,
    lastName,
    email,
    password,
    role: role || 'tourist',
    phone,
    nationality,
  });

  // Create default preferences
  await Preference.create({ user: user._id });

  // Email verification
  try {
    const verifyToken = user.getEmailVerificationToken();
    await user.save({ validateBeforeSave: false });

    const verifyUrl = `${process.env.CLIENT_URL}/verify-email/${verifyToken}`;
    await sendEmail({
      to: user.email,
      subject: 'Welcome to GoCeylon – Verify Your Email',
      html: `<h2>Welcome ${user.firstName}!</h2>
             <p>Please verify your email by clicking the link below:</p>
             <a href="${verifyUrl}">Verify Email</a>
             <p>This link expires in 24 hours.</p>`,
    });
  } catch (emailErr) {
    console.warn('Email send failed (non-fatal):', emailErr.message);
  }

  sendTokenResponse(user, 201, res, 'Registration successful. Please verify your email.');
});

// ─── @route  POST /api/v1/auth/login ─────────────────────────────────────────
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return sendResponse(res, 400, false, 'Email and password are required.');
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    return sendResponse(res, 401, false, 'Invalid credentials.');
  }

  // Account lock check
  if (user.isLocked) {
    return sendResponse(res, 423, false, 'Account temporarily locked. Try again later.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    user.loginAttempts = (user.loginAttempts || 0) + 1;
    if (user.loginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 min lock
      user.loginAttempts = 0;
    }
    await user.save({ validateBeforeSave: false });
    return sendResponse(res, 401, false, 'Invalid credentials.');
  }

  // Reset failed attempts on success
  user.loginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  sendTokenResponse(user, 200, res, 'Login successful.');
});

// ─── @route  POST /api/v1/auth/logout ────────────────────────────────────────
exports.logout = asyncHandler(async (req, res) => {
  res.cookie('token', '', { expires: new Date(0), httpOnly: true });
  return sendResponse(res, 200, true, 'Logged out successfully.');
});

// ─── @route  GET /api/v1/auth/me ─────────────────────────────────────────────
exports.getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  return sendResponse(res, 200, true, 'User fetched.', { data: user });
});

// ─── @route  PUT /api/v1/auth/update-profile ──────────────────────────────────
exports.updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['firstName', 'lastName', 'phone', 'bio', 'nationality', 'preferredLanguage', 'dateOfBirth', 'location', 'avatar'];
  const updates = {};
  allowedFields.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  const user = await User.findByIdAndUpdate(req.user.id, updates, {
    new: true,
    runValidators: true,
  });

  return sendResponse(res, 200, true, 'Profile updated.', { data: user });
});

// ─── @route  PUT /api/v1/auth/change-password ─────────────────────────────────
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id).select('+password');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return sendResponse(res, 401, false, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  sendTokenResponse(user, 200, res, 'Password changed successfully.');
});

// ─── @route  POST /api/v1/auth/forgot-password ────────────────────────────────
exports.forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    return sendResponse(res, 404, false, 'No user with that email address.');
  }

  const resetToken = user.getResetPasswordToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
  try {
    await sendEmail({
      to: user.email,
      subject: 'GoCeylon – Password Reset Request',
      html: `<h2>Password Reset</h2>
             <p>Click the link below to reset your password. Expires in 10 minutes.</p>
             <a href="${resetUrl}">Reset Password</a>`,
    });
    return sendResponse(res, 200, true, 'Password reset email sent.');
  } catch (err) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save({ validateBeforeSave: false });
    return sendResponse(res, 500, false, 'Email could not be sent.');
  }
});

// ─── @route  PUT /api/v1/auth/reset-password/:token ──────────────────────────
exports.resetPassword = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    return sendResponse(res, 400, false, 'Invalid or expired reset token.');
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  sendTokenResponse(user, 200, res, 'Password reset successful.');
});

// ─── @route  GET /api/v1/auth/verify-email/:token ─────────────────────────────
exports.verifyEmail = asyncHandler(async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpire: { $gt: Date.now() },
  });

  if (!user) {
    return sendResponse(res, 400, false, 'Invalid or expired verification token.');
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpire = undefined;
  await user.save({ validateBeforeSave: false });

  return sendResponse(res, 200, true, 'Email verified successfully.');
});

// ─── @route  PUT /api/v1/auth/upload-avatar ───────────────────────────────────
exports.uploadAvatar = asyncHandler(async (req, res) => {
  const { avatarUrl } = req.body;
  if (!avatarUrl) {
    return sendResponse(res, 400, false, 'avatarUrl is required.');
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    {
      avatar: {
        url: avatarUrl,
        publicId: '',
      },
    },
    { new: true }
  );

  return sendResponse(res, 200, true, 'Avatar updated.', { data: user });
});
