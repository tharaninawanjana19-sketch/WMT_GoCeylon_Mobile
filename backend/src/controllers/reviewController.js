const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Activity = require('../models/Activity');
const Event = require('../models/Event');
const asyncHandler = require('../middleware/asyncHandler');
const { sendResponse, sendPaginatedResponse, getPagination } = require('../utils/helpers');

// ─── Helper: Recalculate average rating ──────────────────────────────────────
const updateListingRating = async (type, listingId) => {
  const stats = await Review.aggregate([
    { $match: { [type]: listingId, status: 'approved' } },
    {
      $group: {
        _id: null,
        avgRating: { $avg: '$overallRating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const update = {
    'stats.averageRating': stats.length ? Math.round(stats[0].avgRating * 10) / 10 : 0,
    'stats.totalReviews': stats.length ? stats[0].count : 0,
  };

  if (type === 'activity') {
    await Activity.findByIdAndUpdate(listingId, update);
  } else {
    await Event.findByIdAndUpdate(listingId, update);
  }
};

// ─── @route  POST /api/v1/reviews ─────────────────────────────────────────────
exports.submitReview = asyncHandler(async (req, res) => {
  const { bookingId, overallRating, subRatings, title, comment, isAnonymous } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) return sendResponse(res, 404, false, 'Booking not found.');
  if (booking.tourist.toString() !== req.user.id) {
    return sendResponse(res, 403, false, 'You can only review your own bookings.');
  }
  if (booking.status !== 'completed') {
    return sendResponse(res, 400, false, 'You can only review completed bookings.');
  }
  if (booking.isReviewed) {
    return sendResponse(res, 400, false, 'You have already reviewed this booking.');
  }

  const review = await Review.create({
    reviewer: req.user.id,
    provider: booking.provider,
    booking: bookingId,
    reviewType: booking.bookingType,
    activity: booking.bookingType === 'activity' ? booking.activity : undefined,
    event: booking.bookingType === 'event' ? booking.event : undefined,
    overallRating,
    subRatings,
    title,
    comment,
    isAnonymous,
    status: 'pending',
  });

  booking.isReviewed = true;
  booking.review = review._id;
  await booking.save();

  return sendResponse(res, 201, true, 'Review submitted and pending moderation.', { data: review });
});

// ─── @route  GET /api/v1/reviews/activity/:activityId ─────────────────────────
exports.getActivityReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [reviews, total] = await Promise.all([
    Review.find({ activity: req.params.activityId, status: 'approved' })
      .populate('reviewer', 'firstName lastName avatar nationality')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments({ activity: req.params.activityId, status: 'approved' }),
  ]);

  return sendPaginatedResponse(res, reviews, total, page, limit, 'Reviews fetched.');
});

// ─── @route  GET /api/v1/reviews/event/:eventId ───────────────────────────────
exports.getEventReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [reviews, total] = await Promise.all([
    Review.find({ event: req.params.eventId, status: 'approved' })
      .populate('reviewer', 'firstName lastName avatar nationality')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments({ event: req.params.eventId, status: 'approved' }),
  ]);

  return sendPaginatedResponse(res, reviews, total, page, limit, 'Event reviews fetched.');
});

// ─── @route  POST /api/v1/reviews/:id/helpful ─────────────────────────────────
exports.voteHelpful = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return sendResponse(res, 404, false, 'Review not found.');

  const alreadyVoted = review.votedHelpfulBy.includes(req.user.id);
  if (alreadyVoted) {
    review.votedHelpfulBy = review.votedHelpfulBy.filter((id) => id.toString() !== req.user.id);
    review.helpfulVotes = Math.max(0, review.helpfulVotes - 1);
  } else {
    review.votedHelpfulBy.push(req.user.id);
    review.helpfulVotes += 1;
  }
  await review.save();

  return sendResponse(res, 200, true, alreadyVoted ? 'Vote removed.' : 'Voted helpful.', {
    data: { helpfulVotes: review.helpfulVotes },
  });
});

// ─── @route  POST /api/v1/reviews/:id/respond (provider) ─────────────────────
exports.respondToReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return sendResponse(res, 404, false, 'Review not found.');
  if (review.provider.toString() !== req.user.id) {
    return sendResponse(res, 403, false, 'Only the provider can respond.');
  }

  review.providerResponse = {
    comment: req.body.comment,
    respondedAt: new Date(),
  };
  await review.save();

  return sendResponse(res, 200, true, 'Response added.', { data: review });
});

// ─── ADMIN: Moderation ────────────────────────────────────────────────────────

// ─── @route  GET /api/v1/admin/reviews ────────────────────────────────────────
exports.getAllReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { status } = req.query;
  const query = status ? { status } : {};

  const [reviews, total] = await Promise.all([
    Review.find(query)
      .populate('reviewer', 'firstName lastName email')
      .populate('provider', 'firstName lastName')
      .populate('activity', 'title')
      .populate('event', 'title')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(query),
  ]);

  return sendPaginatedResponse(res, reviews, total, page, limit, 'All reviews.');
});

// ─── @route  PUT /api/v1/admin/reviews/:id/moderate ──────────────────────────
exports.moderateReview = asyncHandler(async (req, res) => {
  const { status, moderationNote } = req.body;

  if (!['approved', 'rejected', 'flagged'].includes(status)) {
    return sendResponse(res, 400, false, 'Invalid moderation status.');
  }

  const review = await Review.findByIdAndUpdate(
    req.params.id,
    {
      status,
      moderationNote,
      moderatedBy: req.user.id,
      moderatedAt: new Date(),
    },
    { new: true }
  );

  if (!review) return sendResponse(res, 404, false, 'Review not found.');

  // Recalculate listing rating
  if (status === 'approved' || status === 'rejected') {
    if (review.activity) await updateListingRating('activity', review.activity);
    if (review.event) await updateListingRating('event', review.event);
  }

  return sendResponse(res, 200, true, `Review ${status}.`, { data: review });
});

// ─── @route  DELETE /api/v1/admin/reviews/:id ─────────────────────────────────
exports.deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return sendResponse(res, 404, false, 'Review not found.');

  const type = review.reviewType;
  const listingId = review[type];

  await review.deleteOne();
  if (listingId) await updateListingRating(type, listingId);

  return sendResponse(res, 200, true, 'Review deleted.');
});
