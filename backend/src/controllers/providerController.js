const ProviderVerification = require('../models/ProviderVerification');
const User = require('../models/User');
const asyncHandler = require('../middleware/asyncHandler');
const { sendResponse } = require('../utils/helpers');
const { Notification } = require('../models/Misc');

// ─── @route  POST /api/v1/providers/apply ─────────────────────────────────────
exports.applyForVerification = asyncHandler(async (req, res) => {
  const existing = await ProviderVerification.findOne({ user: req.user.id });
  if (existing && existing.status !== 'rejected') {
    return sendResponse(res, 400, false, 'Verification already submitted or under review.');
  }

  const data = {
    user: req.user.id,
    ...req.body,
  };

  const verification = existing
    ? await ProviderVerification.findOneAndUpdate({ user: req.user.id }, data, { new: true, runValidators: true })
    : await ProviderVerification.create(data);

  return sendResponse(res, 201, true, 'Provider application submitted.', { data: verification });
});

// ─── @route  GET /api/v1/providers/my-application ────────────────────────────
exports.getMyApplication = asyncHandler(async (req, res) => {
  const verification = await ProviderVerification.findOne({ user: req.user.id });
  if (!verification) {
    return sendResponse(res, 404, false, 'No application found.');
  }
  return sendResponse(res, 200, true, 'Application fetched.', { data: verification });
});

// ─── @route  POST /api/v1/providers/:id/upload-document ──────────────────────
exports.uploadDocument = asyncHandler(async (req, res) => {
  const { docType, documentUrl } = req.body;
  
  if (!documentUrl) return sendResponse(res, 400, false, 'No documentUrl provided.');

  const verification = await ProviderVerification.findOne({ user: req.user.id });
  if (!verification) return sendResponse(res, 404, false, 'Application not found.');

  verification.documents.push({
    type: docType || 'other',
    url: documentUrl,
    publicId: '',
  });
  await verification.save();

  return sendResponse(res, 200, true, 'Document uploaded.', { data: verification });
});

// ─── ADMIN ONLY ────────────────────────────────────────────────────────────────

// ─── @route  GET /api/v1/admin/providers ─────────────────────────────────────
exports.getAllApplications = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const query = status ? { status } : {};
  const skip = (page - 1) * limit;

  const [applications, total] = await Promise.all([
    ProviderVerification.find(query)
      .populate('user', 'firstName lastName email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    ProviderVerification.countDocuments(query),
  ]);

  return res.status(200).json({
    success: true,
    message: 'Applications fetched.',
    data: applications,
    meta: { total, page: Number(page), limit: Number(limit) },
  });
});

// ─── @route  PUT /api/v1/admin/providers/:id/review ──────────────────────────
exports.reviewApplication = asyncHandler(async (req, res) => {
  const { status, adminNote, commissionRate } = req.body;

  if (!['approved', 'rejected', 'suspended'].includes(status)) {
    return sendResponse(res, 400, false, 'Invalid status value.');
  }

  const verification = await ProviderVerification.findById(req.params.id).populate('user');
  if (!verification) return sendResponse(res, 404, false, 'Application not found.');

  verification.status = status;
  verification.adminNote = adminNote;
  verification.reviewedBy = req.user.id;
  verification.reviewedAt = new Date();
  if (commissionRate !== undefined) verification.commissionRate = commissionRate;
  await verification.save();

  // Update user role if approved
  if (status === 'approved') {
    await User.findByIdAndUpdate(verification.user._id, { role: 'provider' });
  }

  // Create notification
  await Notification.create({
    recipient: verification.user._id,
    type: status === 'approved' ? 'provider_approved' : 'provider_rejected',
    title: status === 'approved' ? '🎉 Provider Application Approved!' : 'Application Update',
    body:
      status === 'approved'
        ? 'Congratulations! Your provider application has been approved. You can now list activities.'
        : `Your application was ${status}. ${adminNote || ''}`,
  });

  return sendResponse(res, 200, true, `Application ${status}.`, { data: verification });
});
