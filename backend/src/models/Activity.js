const mongoose = require('mongoose');
const slugify = require('slugify');

const ActivitySchema = new mongoose.Schema(
  {
    // ─── Ownership ────────────────────────────────────────────────────────────
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ─── Core Info ────────────────────────────────────────────────────────────
    title: {
      type: String,
      required: [true, 'Activity title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    slug: { type: String, unique: true },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    shortDescription: {
      type: String,
      maxlength: [250, 'Short description cannot exceed 250 characters'],
    },

    // ─── Category & Type ──────────────────────────────────────────────────────
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    activityType: {
      type: String,
      enum: [
        'adventure',
        'cultural',
        'culinary',
        'nature',
        'community',
        'wellness',
        'educational',
        'entertainment',
      ],
      required: true,
    },
    tags: [{ type: String, trim: true }],

    // ─── Location ─────────────────────────────────────────────────────────────
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        index: '2dsphere',
      },
      address: { type: String },
      city: { type: String },
      district: { type: String },
      province: { type: String },
      country: { type: String, default: 'Sri Lanka' },
      landmark: { type: String },
    },

    // ─── Media ────────────────────────────────────────────────────────────────
    coverImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    images: [
      {
        url: { type: String },
        publicId: { type: String },
        caption: { type: String },
      },
    ],

    // ─── Pricing ──────────────────────────────────────────────────────────────
    pricing: {
      basePrice: { type: Number, required: true, min: 0 },
      currency: { type: String, default: 'LKR' },
      pricePerPerson: { type: Boolean, default: true },
      groupDiscount: {
        enabled: { type: Boolean, default: false },
        minGroupSize: { type: Number },
        discountPercent: { type: Number, min: 0, max: 100 },
      },
    },

    // ─── Schedule & Availability ──────────────────────────────────────────────
    duration: {
      value: { type: Number, required: true },
      unit: { type: String, enum: ['minutes', 'hours', 'days'], default: 'hours' },
    },
    maxParticipants: { type: Number, default: 20 },
    minParticipants: { type: Number, default: 1 },
    availableDays: [
      {
        type: String,
        enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      },
    ],
    timeSlots: [
      {
        startTime: { type: String }, // "09:00"
        endTime: { type: String },   // "12:00"
      },
    ],
    seasonality: {
      yearRound: { type: Boolean, default: true },
      startMonth: { type: Number, min: 1, max: 12 },
      endMonth: { type: Number, min: 1, max: 12 },
    },

    // ─── Features & Requirements ──────────────────────────────────────────────
    whatIncludes: [{ type: String }],
    whatExcludes: [{ type: String }],
    requirements: [{ type: String }],
    meetingPoint: { type: String },
    languages: [{ type: String, default: ['English'] }],
    difficultyLevel: {
      type: String,
      enum: ['easy', 'moderate', 'challenging', 'extreme'],
      default: 'easy',
    },
    ageRestriction: {
      minAge: { type: Number, default: 0 },
      maxAge: { type: Number },
    },
    cancellationPolicy: {
      type: String,
      enum: ['flexible', 'moderate', 'strict'],
      default: 'moderate',
    },

    // ─── Status & Moderation ─────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['draft', 'pending_review', 'active', 'inactive', 'rejected', 'suspended'],
      default: 'draft',
    },
    isVerified: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    rejectionReason: { type: String },

    // ─── Stats ───────────────────────────────────────────────────────────────
    stats: {
      totalBookings: { type: Number, default: 0 },
      totalRevenue: { type: Number, default: 0 },
      averageRating: { type: Number, default: 0, min: 0, max: 5 },
      totalReviews: { type: Number, default: 0 },
      views: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Geo Index ────────────────────────────────────────────────────────────────
ActivitySchema.index({ 'location.coordinates': '2dsphere' });
ActivitySchema.index({ provider: 1 });
ActivitySchema.index({ status: 1 });
ActivitySchema.index({ category: 1 });
ActivitySchema.index({ 'pricing.basePrice': 1 });
ActivitySchema.index({ 'stats.averageRating': -1 });

// ─── Pre-save: Slug generation ────────────────────────────────────────────────
ActivitySchema.pre('save', function (next) {
  if (this.isModified('title')) {
    this.slug = slugify(this.title, { lower: true, strict: true }) + '-' + Date.now();
  }
  next();
});

module.exports = mongoose.model('Activity', ActivitySchema);
