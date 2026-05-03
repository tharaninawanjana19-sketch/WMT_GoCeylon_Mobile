const mongoose = require('mongoose');
const { randomUUID } = require('crypto');

const PaymentSchema = new mongoose.Schema(
  {
    // ─── Reference ────────────────────────────────────────────────────────────
    transactionId: {
      type: String,
      unique: true,
      default: () => 'TXN-' + randomUUID().split('-')[0].toUpperCase() + Date.now(),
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
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },

    // ─── Amounts ──────────────────────────────────────────────────────────────
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'LKR' },
    commissionRate: { type: Number, default: 10 },
    commissionAmount: { type: Number, default: 0 },
    providerAmount: { type: Number, default: 0 },

    // ─── Mock Payment ─────────────────────────────────────────────────────────
    paymentMethod: {
      type: String,
      enum: ['card', 'bank_transfer', 'mobile_wallet', 'cash_on_site'],
      default: 'card',
    },
    paymentGateway: { type: String, default: 'mock_gateway' },
    gatewayTransactionId: { type: String },
    cardLastFour: { type: String },
    cardBrand: { type: String },

    // ─── Status ───────────────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'partially_refunded'],
      default: 'pending',
    },
    failureReason: { type: String },
    processedAt: { type: Date },

    // ─── Refund ───────────────────────────────────────────────────────────────
    refund: {
      amount: { type: Number },
      reason: { type: String },
      processedAt: { type: Date },
      transactionId: { type: String },
    },

    // ─── Invoice & Receipt ────────────────────────────────────────────────────
    invoiceNumber: { type: String, unique: true, sparse: true },
    receiptNumber: { type: String, unique: true, sparse: true },
    invoiceUrl: { type: String },
    receiptUrl: { type: String },

    // ─── Meta ─────────────────────────────────────────────────────────────────
    notes: { type: String },
    ipAddress: { type: String },
  },
  { timestamps: true }
);

PaymentSchema.index({ tourist: 1 });
PaymentSchema.index({ provider: 1 });
PaymentSchema.index({ booking: 1 });
PaymentSchema.index({ status: 1 });
PaymentSchema.index({ transactionId: 1 });

module.exports = mongoose.model('Payment', PaymentSchema);
