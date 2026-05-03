const Booking = require('../models/Booking');
const Activity = require('../models/Activity');
const Event = require('../models/Event');
const asyncHandler = require('../middleware/asyncHandler');
const { sendResponse, sendPaginatedResponse, getPagination } = require('../utils/helpers');
const { Notification } = require('../models/Misc');

// ─── @route  POST /api/v1/bookings ────────────────────────────────────────────
exports.createBooking = asyncHandler(async (req, res) => {
  const {
    bookingType, activityId, eventId, bookingDate,
    timeSlot, numberOfParticipants, ticketType, guestDetails,
  } = req.body;

  let listingDoc;
  let pricePerPerson;
  let providerId;

  if (bookingType === 'activity') {
    listingDoc = await Activity.findById(activityId);
    if (!listingDoc || listingDoc.status !== 'active') {
      return sendResponse(res, 404, false, 'Activity not found or unavailable.');
    }
    pricePerPerson = listingDoc.pricing.basePrice;
    providerId = listingDoc.provider;
  } else if (bookingType === 'event') {
    listingDoc = await Event.findById(eventId);
    if (!listingDoc || listingDoc.status !== 'published') {
      return sendResponse(res, 404, false, 'Event not found or unavailable.');
    }
    // Find ticket price
    const ticket = listingDoc.ticketTypes.find((t) => t.name === ticketType);
    pricePerPerson = ticket ? ticket.price : 0;
    providerId = listingDoc.provider;
  } else {
    return sendResponse(res, 400, false, 'Invalid booking type.');
  }

  const totalAmount = pricePerPerson * numberOfParticipants;

  const booking = await Booking.create({
    tourist: req.user.id,
    provider: providerId,
    bookingType,
    activity: bookingType === 'activity' ? activityId : undefined,
    event: bookingType === 'event' ? eventId : undefined,
    bookingDate: new Date(bookingDate),
    timeSlot,
    numberOfParticipants,
    ticketType,
    pricePerPerson,
    totalAmount,
    guestDetails,
    status: 'pending',
  });

  // Notify provider
  await Notification.create({
    recipient: providerId,
    type: 'booking_confirmed',
    title: '📅 New Booking Received',
    body: `A new booking has been made for ${listingDoc.title}. Reference: ${booking.bookingReference}`,
    data: { bookingId: booking._id },
  });

  return sendResponse(res, 201, true, 'Booking created.', { data: booking });
});

// ─── @route  GET /api/v1/bookings/my-bookings ─────────────────────────────────
exports.getMyBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { status } = req.query;
  const query = { tourist: req.user.id };
  if (status) query.status = status;

  const [bookings, total] = await Promise.all([
    Booking.find(query)
      .populate('activity', 'title coverImage location')
      .populate('event', 'title coverImage startDateTime')
      .populate('provider', 'firstName lastName avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(query),
  ]);

  return sendPaginatedResponse(res, bookings, total, page, limit, 'Bookings fetched.');
});

// ─── @route  GET /api/v1/bookings/:id ─────────────────────────────────────────
exports.getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('tourist', 'firstName lastName email phone avatar')
    .populate('provider', 'firstName lastName avatar')
    .populate('activity', 'title coverImage location pricing')
    .populate('event', 'title coverImage startDateTime location');

  if (!booking) return sendResponse(res, 404, false, 'Booking not found.');

  // Only tourist or provider can view
  if (
    booking.tourist._id.toString() !== req.user.id &&
    booking.provider._id.toString() !== req.user.id &&
    req.user.role !== 'admin'
  ) {
    return sendResponse(res, 403, false, 'Not authorized.');
  }

  return sendResponse(res, 200, true, 'Booking fetched.', { data: booking });
});

// ─── @route  PUT /api/v1/bookings/:id/cancel ──────────────────────────────────
exports.cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return sendResponse(res, 404, false, 'Booking not found.');

  if (
    booking.tourist.toString() !== req.user.id &&
    booking.provider.toString() !== req.user.id &&
    req.user.role !== 'admin'
  ) {
    return sendResponse(res, 403, false, 'Not authorized.');
  }

  if (['cancelled', 'completed', 'refunded'].includes(booking.status)) {
    return sendResponse(res, 400, false, `Cannot cancel a ${booking.status} booking.`);
  }

  booking.status = 'cancelled';
  booking.cancellationReason = req.body.reason || 'No reason provided';
  booking.cancelledBy = req.user.id;
  booking.cancelledAt = new Date();
  await booking.save();

  // Notify the other party
  const notifyUserId =
    booking.tourist.toString() === req.user.id ? booking.provider : booking.tourist;

  await Notification.create({
    recipient: notifyUserId,
    type: 'booking_cancelled',
    title: '❌ Booking Cancelled',
    body: `Booking ${booking.bookingReference} has been cancelled.`,
    data: { bookingId: booking._id },
  });

  return sendResponse(res, 200, true, 'Booking cancelled.', { data: booking });
});

// ─── @route  PUT /api/v1/bookings/:id/confirm ─────────────────────────────────
exports.confirmBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return sendResponse(res, 404, false, 'Booking not found.');

  if (booking.provider.toString() !== req.user.id && req.user.role !== 'admin') {
    return sendResponse(res, 403, false, 'Only the provider can confirm.');
  }

  booking.status = 'confirmed';
  booking.confirmedAt = new Date();
  await booking.save();

  await Notification.create({
    recipient: booking.tourist,
    type: 'booking_confirmed',
    title: '✅ Booking Confirmed!',
    body: `Your booking ${booking.bookingReference} has been confirmed!`,
    data: { bookingId: booking._id },
  });

  return sendResponse(res, 200, true, 'Booking confirmed.', { data: booking });
});

// ─── @route  GET /api/v1/bookings/check-availability ─────────────────────────
exports.checkAvailability = asyncHandler(async (req, res) => {
  const { activityId, date, timeSlot } = req.query;
  if (!activityId || !date) {
    return sendResponse(res, 400, false, 'activityId and date are required.');
  }

  const activity = await Activity.findById(activityId);
  if (!activity) return sendResponse(res, 404, false, 'Activity not found.');

  const bookingDate = new Date(date);
  const query = {
    activity: activityId,
    bookingDate,
    status: { $in: ['pending', 'confirmed'] },
  };
  if (timeSlot) query['timeSlot.startTime'] = timeSlot;

  const existingBookings = await Booking.find(query);
  const bookedParticipants = existingBookings.reduce((sum, b) => sum + b.numberOfParticipants, 0);
  const available = activity.maxParticipants - bookedParticipants;

  return sendResponse(res, 200, true, 'Availability checked.', {
    data: {
      date,
      timeSlot,
      maxParticipants: activity.maxParticipants,
      bookedParticipants,
      availableSpots: Math.max(0, available),
      isAvailable: available > 0,
    },
  });
});

// ─── @route  GET /api/v1/bookings/provider (provider view) ───────────────────
exports.getProviderBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { status } = req.query;
  const query = { provider: req.user.id };
  if (status) query.status = status;

  const [bookings, total] = await Promise.all([
    Booking.find(query)
      .populate('tourist', 'firstName lastName email phone avatar')
      .populate('activity', 'title')
      .populate('event', 'title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(query),
  ]);

  return sendPaginatedResponse(res, bookings, total, page, limit, 'Provider bookings fetched.');
});
