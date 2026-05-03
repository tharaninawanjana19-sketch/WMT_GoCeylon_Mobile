const { SavedLocation, Itinerary, Preference, Notification } = require('../models/Misc');
const Activity = require('../models/Activity');
const Event = require('../models/Event');
const asyncHandler = require('../middleware/asyncHandler');
const { sendResponse, sendPaginatedResponse, getPagination, buildGeoQuery } = require('../utils/helpers');

// ───────────────────────────────────────────────────────────────────────────────
//   SAVED LOCATIONS
// ───────────────────────────────────────────────────────────────────────────────

// @route GET /api/v1/discovery/saved
exports.getSavedLocations = asyncHandler(async (req, res) => {
  const saved = await SavedLocation.find({ user: req.user.id })
    .populate('activity', 'title coverImage pricing stats')
    .populate('event', 'title coverImage startDateTime')
    .sort({ createdAt: -1 });
  return sendResponse(res, 200, true, 'Saved locations.', { data: saved });
});

// @route POST /api/v1/discovery/saved
exports.saveLocation = asyncHandler(async (req, res) => {
  const existing = await SavedLocation.findOne({
    user: req.user.id,
    activity: req.body.activityId,
    event: req.body.eventId,
  });
  if (existing) {
    await existing.deleteOne();
    return sendResponse(res, 200, true, 'Removed from saved.');
  }

  const saved = await SavedLocation.create({
    user: req.user.id,
    name: req.body.name,
    type: req.body.type || 'custom',
    activity: req.body.activityId,
    event: req.body.eventId,
    location: req.body.location,
    notes: req.body.notes,
    tags: req.body.tags,
  });
  return sendResponse(res, 201, true, 'Location saved.', { data: saved });
});

// @route DELETE /api/v1/discovery/saved/:id
exports.removeSavedLocation = asyncHandler(async (req, res) => {
  const saved = await SavedLocation.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!saved) return sendResponse(res, 404, false, 'Saved location not found.');
  return sendResponse(res, 200, true, 'Removed from saved.');
});

// ───────────────────────────────────────────────────────────────────────────────
//   ITINERARY
// ───────────────────────────────────────────────────────────────────────────────

// @route GET /api/v1/discovery/itineraries
exports.getItineraries = asyncHandler(async (req, res) => {
  const itineraries = await Itinerary.find({ user: req.user.id }).sort({ createdAt: -1 });
  return sendResponse(res, 200, true, 'Itineraries fetched.', { data: itineraries });
});

// @route POST /api/v1/discovery/itineraries
exports.createItinerary = asyncHandler(async (req, res) => {
  const itinerary = await Itinerary.create({ ...req.body, user: req.user.id });
  return sendResponse(res, 201, true, 'Itinerary created.', { data: itinerary });
});

// @route PUT /api/v1/discovery/itineraries/:id
exports.updateItinerary = asyncHandler(async (req, res) => {
  const itinerary = await Itinerary.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!itinerary) return sendResponse(res, 404, false, 'Itinerary not found.');
  return sendResponse(res, 200, true, 'Itinerary updated.', { data: itinerary });
});

// @route DELETE /api/v1/discovery/itineraries/:id
exports.deleteItinerary = asyncHandler(async (req, res) => {
  const itinerary = await Itinerary.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!itinerary) return sendResponse(res, 404, false, 'Itinerary not found.');
  return sendResponse(res, 200, true, 'Itinerary deleted.');
});

// ───────────────────────────────────────────────────────────────────────────────
//   PREFERENCES
// ───────────────────────────────────────────────────────────────────────────────

// @route GET /api/v1/discovery/preferences
exports.getPreferences = asyncHandler(async (req, res) => {
  const prefs = await Preference.findOne({ user: req.user.id }).populate('categories', 'name icon');
  return sendResponse(res, 200, true, 'Preferences fetched.', { data: prefs });
});

// @route PUT /api/v1/discovery/preferences
exports.updatePreferences = asyncHandler(async (req, res) => {
  const prefs = await Preference.findOneAndUpdate(
    { user: req.user.id },
    req.body,
    { new: true, upsert: true, runValidators: true }
  );
  return sendResponse(res, 200, true, 'Preferences updated.', { data: prefs });
});

// ───────────────────────────────────────────────────────────────────────────────
//   RECOMMENDATIONS
// ───────────────────────────────────────────────────────────────────────────────

// @route GET /api/v1/discovery/recommendations
exports.getRecommendations = asyncHandler(async (req, res) => {
  const prefs = await Preference.findOne({ user: req.user.id });

  const query = { status: 'active' };
  if (prefs?.activityTypes?.length) query.activityType = { $in: prefs.activityTypes };
  if (prefs?.budgetRange) {
    query['pricing.basePrice'] = {
      $gte: prefs.budgetRange.min,
      $lte: prefs.budgetRange.max,
    };
  }

  const recommended = await Activity.find(query)
    .populate('category', 'name icon')
    .sort({ 'stats.averageRating': -1, 'stats.totalBookings': -1 })
    .limit(20);

  return sendResponse(res, 200, true, 'Recommendations.', { data: recommended });
});

// ───────────────────────────────────────────────────────────────────────────────
//   NOTIFICATIONS
// ───────────────────────────────────────────────────────────────────────────────

// @route GET /api/v1/notifications
exports.getNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { unreadOnly } = req.query;
  const query = { recipient: req.user.id };
  if (unreadOnly === 'true') query.isRead = false;

  const [notifications, total] = await Promise.all([
    Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(query),
  ]);

  const unreadCount = await Notification.countDocuments({ recipient: req.user.id, isRead: false });

  return res.status(200).json({
    success: true,
    message: 'Notifications fetched.',
    data: notifications,
    unreadCount,
    meta: { total, page: Number(page), limit: Number(limit) },
  });
});

// @route PUT /api/v1/notifications/:id/read
exports.markAsRead = asyncHandler(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user.id },
    { isRead: true, readAt: new Date() }
  );
  return sendResponse(res, 200, true, 'Notification marked as read.');
});

// @route PUT /api/v1/notifications/read-all
exports.markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user.id, isRead: false }, { isRead: true, readAt: new Date() });
  return sendResponse(res, 200, true, 'All notifications marked as read.');
});
