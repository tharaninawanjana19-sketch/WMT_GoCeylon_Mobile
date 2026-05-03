const Activity = require('../models/Activity');
const Category = require('../models/Category');
const asyncHandler = require('../middleware/asyncHandler');
const { sendResponse, sendPaginatedResponse, getPagination, buildGeoQuery } = require('../utils/helpers');

// ─── @route  POST /api/v1/activities ──────────────────────────────────────────
exports.createActivity = asyncHandler(async (req, res) => {
  const activity = await Activity.create({
    ...req.body,
    provider: req.user.id,
  });
  return sendResponse(res, 201, true, 'Activity created.', { data: activity });
});

// ─── @route  GET /api/v1/activities ───────────────────────────────────────────
exports.getActivities = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const {
    category, activityType, status, minPrice, maxPrice,
    difficulty, search, lat, lng, maxDistance, sort,
  } = req.query;

  const query = {};

  // Public facing – only show active
  if (!req.user || req.user.role === 'tourist') {
    query.status = 'active';
  } else if (status) {
    query.status = status;
  }

  if (category) query.category = category;
  if (activityType) query.activityType = activityType;
  if (difficulty) query.difficultyLevel = difficulty;
  if (minPrice || maxPrice) {
    query['pricing.basePrice'] = {};
    if (minPrice) query['pricing.basePrice'].$gte = Number(minPrice);
    if (maxPrice) query['pricing.basePrice'].$lte = Number(maxPrice);
  }
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { tags: { $regex: search, $options: 'i' } },
    ];
  }

  // Geospatial filter
  if (lat && lng) {
    query['location.coordinates'] = buildGeoQuery(lat, lng, maxDistance || 50);
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    rating: { 'stats.averageRating': -1 },
    price_asc: { 'pricing.basePrice': 1 },
    price_desc: { 'pricing.basePrice': -1 },
    popular: { 'stats.totalBookings': -1 },
  };
  const sortObj = sortMap[sort] || { createdAt: -1 };

  const [activities, total] = await Promise.all([
    Activity.find(query)
      .populate('provider', 'firstName lastName avatar')
      .populate('category', 'name slug icon')
      .sort(sortObj)
      .skip(skip)
      .limit(limit),
    Activity.countDocuments(query),
  ]);

  return sendPaginatedResponse(res, activities, total, page, limit, 'Activities fetched.');
});

// ─── @route  GET /api/v1/activities/:id ───────────────────────────────────────
exports.getActivity = asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id)
    .populate('provider', 'firstName lastName avatar bio phone')
    .populate('category', 'name slug icon');

  if (!activity) return sendResponse(res, 404, false, 'Activity not found.');

  // Increment view count
  await Activity.findByIdAndUpdate(req.params.id, { $inc: { 'stats.views': 1 } });

  return sendResponse(res, 200, true, 'Activity fetched.', { data: activity });
});

// ─── @route  PUT /api/v1/activities/:id ───────────────────────────────────────
exports.updateActivity = asyncHandler(async (req, res) => {
  let activity = await Activity.findById(req.params.id);
  if (!activity) return sendResponse(res, 404, false, 'Activity not found.');

  if (activity.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return sendResponse(res, 403, false, 'Not authorized to edit this activity.');
  }

  activity = await Activity.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  return sendResponse(res, 200, true, 'Activity updated.', { data: activity });
});

// ─── @route  DELETE /api/v1/activities/:id ─────────────────────────────────────
exports.deleteActivity = asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id);
  if (!activity) return sendResponse(res, 404, false, 'Activity not found.');

  if (activity.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return sendResponse(res, 403, false, 'Not authorized.');
  }

  await activity.deleteOne();
  return sendResponse(res, 200, true, 'Activity deleted.');
});

// ─── @route  GET /api/v1/activities/provider/me ─────────────────────────────
exports.getProviderActivities = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [activities, total] = await Promise.all([
    Activity.find({ provider: req.user.id })
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Activity.countDocuments({ provider: req.user.id }),
  ]);

  return sendPaginatedResponse(res, activities, total, page, limit, 'Provider activities fetched.');
});

// ─── @route  POST /api/v1/activities/:id/upload-images ───────────────────────
exports.uploadImages = asyncHandler(async (req, res) => {
  const { images } = req.body;
  if (!images || !Array.isArray(images) || images.length === 0) {
    return sendResponse(res, 400, false, 'Please provide an array of image URLs.');
  }

  const activity = await Activity.findById(req.params.id);
  if (!activity) return sendResponse(res, 404, false, 'Activity not found.');

  if (activity.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return sendResponse(res, 403, false, 'Not authorized.');
  }

  const newImages = images.map((url) => ({ url, publicId: '' }));

  if (!activity.coverImage.url && newImages.length > 0) {
    activity.coverImage = { url: newImages[0].url, publicId: '' };
  }

  activity.images.push(...newImages);
  await activity.save();

  return sendResponse(res, 200, true, 'Images added to activity.', { data: activity });
});

// ─── @route  GET /api/v1/activities/nearby ────────────────────────────────────
exports.getNearbyActivities = asyncHandler(async (req, res) => {
  const { lat, lng, maxDistance = 20 } = req.query;
  if (!lat || !lng) return sendResponse(res, 400, false, 'lat and lng are required.');

  const activities = await Activity.find({
    status: 'active',
    'location.coordinates': buildGeoQuery(lat, lng, maxDistance),
  })
    .populate('provider', 'firstName lastName avatar')
    .populate('category', 'name icon')
    .limit(50);

  return sendResponse(res, 200, true, 'Nearby activities.', { data: activities });
});

// ─── ADMIN: Moderate ──────────────────────────────────────────────────────────
exports.moderateActivity = asyncHandler(async (req, res) => {
  const { status, rejectionReason } = req.body;

  const activity = await Activity.findByIdAndUpdate(
    req.params.id,
    { status, rejectionReason, isVerified: status === 'active' },
    { new: true }
  );

  if (!activity) return sendResponse(res, 404, false, 'Activity not found.');
  return sendResponse(res, 200, true, `Activity ${status}.`, { data: activity });
});
