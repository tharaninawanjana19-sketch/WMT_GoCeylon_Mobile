const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema(
  {
    // ─── Reviewer ─────────────────────────────────────────────────────────────
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true, // one review per booking
    },

    // ─── Subject ──────────────────────────────────────────────────────────────
    reviewType: { type: String, enum: ['activity', 'event'], required: true },
    activity: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity' },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },

    // ─── Ratings ──────────────────────────────────────────────────────────────
    overallRating: {
      type: Number,
      required: true,
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    subRatings: {
      valueForMoney: { type: Number, min: 1, max: 5 },
      guideQuality: { type: Number, min: 1, max: 5 },
      safety: { type: Number, min: 1, max: 5 },
      accuracy: { type: Number, min: 1, max: 5 },
    },

    // ─── Content ──────────────────────────────────────────────────────────────
    title: { type: String, maxlength: [100] },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      maxlength: [2000],
    },
    photos: [
      {
        url: { type: String },
        publicId: { type: String },
      },
    ],

    // ─── Moderation ───────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'flagged'],
      default: 'pending',
    },
    moderationNote: { type: String },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    moderatedAt: { type: Date },

    // ─── Helpful Votes ────────────────────────────────────────────────────────
    helpfulVotes: { type: Number, default: 0 },
    votedHelpfulBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // ─── Provider Response ────────────────────────────────────────────────────
    providerResponse: {
      comment: { type: String, maxlength: [1000] },
      respondedAt: { type: Date },
    },

    isAnonymous: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ReviewSchema.index({ reviewer: 1 });
ReviewSchema.index({ provider: 1 });
ReviewSchema.index({ activity: 1 });
ReviewSchema.index({ event: 1 });
ReviewSchema.index({ overallRating: -1 });
ReviewSchema.index({ status: 1 });

module.exports = mongoose.model('Review', ReviewSchema);
