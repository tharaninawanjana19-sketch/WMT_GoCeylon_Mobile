const mongoose = require('mongoose');

// ─── Notification ─────────────────────────────────────────────────────────────
const NotificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'booking_confirmed',
        'booking_cancelled',
        'booking_reminder',
        'payment_received',
        'payment_failed',
        'review_received',
        'review_reply',
        'provider_approved',
        'provider_rejected',
        'new_message',
        'system_alert',
        'payout_processed',
        'activity_approved',
        'activity_rejected',
      ],
      required: true,
    },
    title: { type: String, required: true },
    body: { type: String, required: true },
    data: { type: mongoose.Schema.Types.Mixed }, // extra payload
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    link: { type: String }, // deep link / URL
    image: { type: String },
  },
  { timestamps: true }
);

NotificationSchema.index({ recipient: 1, isRead: 1 });
NotificationSchema.index({ createdAt: -1 });

// ─── Saved Location ───────────────────────────────────────────────────────────
const SavedLocationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['activity', 'event', 'place', 'custom'],
      default: 'custom',
    },
    activity: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity' },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number] }, // [lng, lat]
      address: { type: String },
      city: { type: String },
    },
    notes: { type: String, maxlength: [500] },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

SavedLocationSchema.index({ user: 1 });
SavedLocationSchema.index({ 'location.coordinates': '2dsphere' });

// ─── Itinerary ────────────────────────────────────────────────────────────────
const ItinerarySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: { type: String, required: true, maxlength: [100] },
    description: { type: String, maxlength: [500] },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isPublic: { type: Boolean, default: false },
    days: [
      {
        dayNumber: { type: Number },
        date: { type: Date },
        items: [
          {
            order: { type: Number },
            type: { type: String, enum: ['activity', 'event', 'custom'] },
            activity: { type: mongoose.Schema.Types.ObjectId, ref: 'Activity' },
            event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
            customTitle: { type: String },
            customLocation: { type: String },
            startTime: { type: String },
            endTime: { type: String },
            notes: { type: String },
          },
        ],
      },
    ],
    coverImage: { type: String },
    totalBudget: { type: Number },
    currency: { type: String, default: 'LKR' },
    tags: [{ type: String }],
  },
  { timestamps: true }
);

ItinerarySchema.index({ user: 1 });

// ─── User Preferences ─────────────────────────────────────────────────────────
const PreferenceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    categories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
    activityTypes: [{ type: String }],
    budgetRange: {
      min: { type: Number, default: 0 },
      max: { type: Number, default: 100000 },
      currency: { type: String, default: 'LKR' },
    },
    preferredDifficulty: [{ type: String }],
    preferredLanguages: [{ type: String, default: ['English'] }],
    maxDistance: { type: Number, default: 50 }, // km
    notificationSettings: {
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      bookingReminders: { type: Boolean, default: true },
      promotions: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

// ─── Admin Action ─────────────────────────────────────────────────────────────
const AdminActionSchema = new mongoose.Schema(
  {
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: {
      type: String,
      enum: ['user', 'activity', 'event', 'review', 'booking', 'payment', 'provider'],
      required: true,
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    action: {
      type: String,
      enum: [
        'approve',
        'reject',
        'suspend',
        'ban',
        'unban',
        'feature',
        'unfeature',
        'delete',
        'restore',
        'warn',
      ],
      required: true,
    },
    reason: { type: String },
    notes: { type: String },
    metadata: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

AdminActionSchema.index({ admin: 1 });
AdminActionSchema.index({ targetType: 1, targetId: 1 });

module.exports = {
  Notification: mongoose.model('Notification', NotificationSchema),
  SavedLocation: mongoose.model('SavedLocation', SavedLocationSchema),
  Itinerary: mongoose.model('Itinerary', ItinerarySchema),
  Preference: mongoose.model('Preference', PreferenceSchema),
  AdminAction: mongoose.model('AdminAction', AdminActionSchema),
};
