const mongoose = require('mongoose');
const { randomUUID } = require('crypto');

const BookingSchema = new mongoose.Schema(
  {
    // ─── Reference ────────────────────────────────────────────────────────────
    bookingReference: {
      type: String,
      unique: true,
      default: () => 'GCB-' + randomUUID().split('-')[0].toUpperCase(),
    },

    // ─── Parties ──────────────────────────────────────────────────────────────
    tourist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // ─── What was booked ──────────────────────────────────────────────────────
    bookingType: {
      type: String,
      enum: ['activity', 'event'],
      required: true,
    },
    activity: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Activity',
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
    },

    // ─── Schedule ─────────────────────────────────────────────────────────────
    bookingDate: { type: Date, required: true },
    timeSlot: {
      startTime: { type: String },
      endTime: { type: String },
    },
    numberOfParticipants: {
      type: Number,
      required: true,
      min: [1, 'At least 1 participant required'],
    },
    ticketType: { type: String }, // for events

    // ─── Pricing Snapshot ─────────────────────────────────────────────────────
    pricePerPerson: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'LKR' },
    platformFee: { type: Number, default: 0 },
    providerAmount: { type: Number, default: 0 },

    // ─── Status ───────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed', 'no_show', 'refunded'],
      default: 'pending',
    },
    cancellationReason: { type: String },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancelledAt: { type: Date },
    confirmedAt: { type: Date },
    completedAt: { type: Date },

    // ─── Guest Info ───────────────────────────────────────────────────────────
    guestDetails: {
      name: { type: String },
      email: { type: String },
      phone: { type: String },
      specialRequests: { type: String },
    },

    // ─── Payment Ref ──────────────────────────────────────────────────────────
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
    },

    // ─── Review ───────────────────────────────────────────────────────────────
    isReviewed: { type: Boolean, default: false },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
    },
  },
  { timestamps: true }
);

BookingSchema.index({ tourist: 1 });
BookingSchema.index({ provider: 1 });
BookingSchema.index({ bookingDate: 1 });
BookingSchema.index({ status: 1 });
BookingSchema.index({ bookingReference: 1 });

module.exports = mongoose.model('Booking', BookingSchema);
