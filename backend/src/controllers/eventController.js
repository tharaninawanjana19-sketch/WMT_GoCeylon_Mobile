const Event = require('../models/Event');
const asyncHandler = require('../middleware/asyncHandler');
const { sendResponse, sendPaginatedResponse, getPagination, buildGeoQuery } = require('../utils/helpers');

// ─── @route  POST /api/v1/events ──────────────────────────────────────────────
exports.createEvent = asyncHandler(async (req, res) => {
  const event = await Event.create({ ...req.body, provider: req.user.id });
  return sendResponse(res, 201, true, 'Event created.', { data: event });
});

// ─── @route  GET /api/v1/events ───────────────────────────────────────────────
exports.getEvents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { eventType, status, search, lat, lng, maxDistance, sort, upcoming } = req.query;

  const query = {};
  if (!req.user || req.user.role === 'tourist') query.status = 'published';
  else if (status) query.status = status;

  if (eventType) query.eventType = eventType;
  if (upcoming === 'true') query.startDateTime = { $gte: new Date() };
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }
  if (lat && lng) {
    query['location.coordinates'] = buildGeoQuery(lat, lng, maxDistance || 50);
  }

  const sortMap = {
    newest: { createdAt: -1 },
    upcoming: { startDateTime: 1 },
    rating: { 'stats.averageRating': -1 },
    popular: { 'stats.totalBookings': -1 },
  };

  const [events, total] = await Promise.all([
    Event.find(query)
      .populate('provider', 'firstName lastName avatar')
      .populate('category', 'name icon')
      .sort(sortMap[sort] || { startDateTime: 1 })
      .skip(skip)
      .limit(limit),
    Event.countDocuments(query),
  ]);

  return sendPaginatedResponse(res, events, total, page, limit, 'Events fetched.');
});

// ─── @route  GET /api/v1/events/:id ───────────────────────────────────────────
exports.getEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('provider', 'firstName lastName avatar bio')
    .populate('category', 'name icon');

  if (!event) return sendResponse(res, 404, false, 'Event not found.');
  await Event.findByIdAndUpdate(req.params.id, { $inc: { 'stats.views': 1 } });
  return sendResponse(res, 200, true, 'Event fetched.', { data: event });
});

// ─── @route  PUT /api/v1/events/:id ───────────────────────────────────────────
exports.updateEvent = asyncHandler(async (req, res) => {
  let event = await Event.findById(req.params.id);
  if (!event) return sendResponse(res, 404, false, 'Event not found.');
  if (event.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return sendResponse(res, 403, false, 'Not authorized.');
  }
  event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  return sendResponse(res, 200, true, 'Event updated.', { data: event });
});

// ─── @route  DELETE /api/v1/events/:id ────────────────────────────────────────
exports.deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) return sendResponse(res, 404, false, 'Event not found.');
  if (event.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return sendResponse(res, 403, false, 'Not authorized.');
  }
  await event.deleteOne();
  return sendResponse(res, 200, true, 'Event deleted.');
});

// ─── @route  GET /api/v1/events/provider/me ──────────────────────────────────
exports.getProviderEvents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const [events, total] = await Promise.all([
    Event.find({ provider: req.user.id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Event.countDocuments({ provider: req.user.id }),
  ]);
  return sendPaginatedResponse(res, events, total, page, limit, 'Provider events fetched.');
});

// ─── @route  POST /api/v1/events/:id/upload-images ───────────────────────────
exports.uploadImages = asyncHandler(async (req, res) => {
  const { images } = req.body;
  if (!images || !Array.isArray(images) || images.length === 0) {
    return sendResponse(res, 400, false, 'Please provide an array of image URLs.');
  }
  const event = await Event.findById(req.params.id);
  if (!event) return sendResponse(res, 404, false, 'Event not found.');
  if (event.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return sendResponse(res, 403, false, 'Not authorized.');
  }

  const newImages = images.map((url) => ({ url, publicId: '' }));
  if (!event.coverImage.url) {
    event.coverImage = { url: newImages[0].url, publicId: '' };
  }
  event.images.push(...newImages);
  await event.save();
  return sendResponse(res, 200, true, 'Images added to event.', { data: event });
});

// ─── @route  GET /api/v1/events/nearby ────────────────────────────────────────
exports.getNearbyEvents = asyncHandler(async (req, res) => {
  const { lat, lng, maxDistance = 20 } = req.query;
  if (!lat || !lng) return sendResponse(res, 400, false, 'lat and lng are required.');

  const events = await Event.find({
    status: 'published',
    startDateTime: { $gte: new Date() },
    'location.coordinates': buildGeoQuery(lat, lng, maxDistance),
  })
    .populate('provider', 'firstName lastName avatar')
    .limit(50);

  return sendResponse(res, 200, true, 'Nearby events.', { data: events });
});

// ─── CATEGORIES ───────────────────────────────────────────────────────────────
const Category = require('../models/Category');
const slugify = require('slugify');

exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1 });
  return sendResponse(res, 200, true, 'Categories fetched.', { data: categories });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create({
    ...req.body,
    slug: slugify(req.body.name, { lower: true, strict: true }),
  });
  return sendResponse(res, 201, true, 'Category created.', { data: category });
});
