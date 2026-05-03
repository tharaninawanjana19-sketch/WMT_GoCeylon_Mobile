const mongoose = require('mongoose');
const slugify = require('slugify');

const EventSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    slug: { type: String, unique: true },
    description: {
      type: String,
      required: true,
      maxlength: [3000],
    },
    shortDescription: { type: String, maxlength: [250] },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
    },
    eventType: {
      type: String,
      enum: ['festival', 'workshop', 'concert', 'sport', 'cultural', 'food', 'market', 'tour', 'other'],
      required: true,
    },
    tags: [{ type: String }],

    // ─── Dates ────────────────────────────────────────────────────────────────
    startDateTime: { type: Date, required: true },
    endDateTime: { type: Date, required: true },
    isRecurring: { type: Boolean, default: false },
    recurrenceRule: { type: String }, // RRULE format

    // ─── Location ─────────────────────────────────────────────────────────────
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
      venueName: { type: String },
      address: { type: String },
      city: { type: String },
      district: { type: String },
      country: { type: String, default: 'Sri Lanka' },
    },
    isOnline: { type: Boolean, default: false },
    onlineLink: { type: String },

    // ─── Media ────────────────────────────────────────────────────────────────
    coverImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    images: [{ url: String, publicId: String, caption: String }],

    // ─── Tickets & Pricing ────────────────────────────────────────────────────
    ticketTypes: [
      {
        name: { type: String, required: true }, // e.g. "General", "VIP"
        price: { type: Number, required: true, min: 0 },
        currency: { type: String, default: 'LKR' },
        totalQuantity: { type: Number, required: true },
        soldQuantity: { type: Number, default: 0 },
        description: { type: String },
      },
    ],
    isFree: { type: Boolean, default: false },

    // ─── Capacity ─────────────────────────────────────────────────────────────
    maxAttendees: { type: Number },
    currentAttendees: { type: Number, default: 0 },

    // ─── Organizer ────────────────────────────────────────────────────────────
    organizer: {
      name: { type: String },
      contact: { type: String },
      website: { type: String },
    },

    // ─── Status ───────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['draft', 'published', 'cancelled', 'completed', 'postponed'],
      default: 'draft',
    },
    isFeatured: { type: Boolean, default: false },
    cancellationReason: { type: String },

    // ─── Stats ───────────────────────────────────────────────────────────────
    stats: {
      totalBookings: { type: Number, default: 0 },
      totalRevenue: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0 },
      totalReviews: { type: Number, default: 0 },
      views: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

EventSchema.index({ 'location.coordinates': '2dsphere' });
EventSchema.index({ provider: 1 });
EventSchema.index({ status: 1 });
EventSchema.index({ startDateTime: 1 });

EventSchema.pre('save', function (next) {
  if (this.isModified('title')) {
    this.slug = slugify(this.title, { lower: true, strict: true }) + '-' + Date.now();
  }
  next();
});

module.exports = mongoose.model('Event', EventSchema);
