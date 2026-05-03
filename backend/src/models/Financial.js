const mongoose = require('mongoose');
const { randomUUID } = require('crypto');

// ─── Invoice ──────────────────────────────────────────────────────────────────
const InvoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      unique: true,
      default: () => 'INV-' + Date.now() + '-' + randomUUID().split('-')[0].toUpperCase(),
    },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment', required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    tourist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    items: [
      {
        description: { type: String },
        quantity: { type: Number },
        unitPrice: { type: Number },
        total: { type: Number },
      },
    ],
    subtotal: { type: Number },
    tax: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    totalAmount: { type: Number },
    currency: { type: String, default: 'LKR' },
    dueDate: { type: Date },
    paidAt: { type: Date },
    status: {
      type: String,
      enum: ['draft', 'sent', 'paid', 'overdue', 'cancelled'],
      default: 'draft',
    },
    notes: { type: String },
    pdfUrl: { type: String },
  },
  { timestamps: true }
);

// ─── Payout ───────────────────────────────────────────────────────────────────
const PayoutSchema = new mongoose.Schema(
  {
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    payments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Payment' }],
    payoutReference: {
      type: String,
      unique: true,
      default: () => 'PAY-' + randomUUID().split('-')[0].toUpperCase(),
    },
    totalAmount: { type: Number, required: true },
    currency: { type: String, default: 'LKR' },
    period: {
      from: { type: Date },
      to: { type: Date },
    },
    bankDetails: {
      accountName: { type: String },
      accountNumber: { type: String },
      bankName: { type: String },
      branch: { type: String },
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    processedAt: { type: Date },
    notes: { type: String },
  },
  { timestamps: true }
);

PayoutSchema.index({ provider: 1 });
PayoutSchema.index({ status: 1 });

module.exports = {
  Invoice: mongoose.model('Invoice', InvoiceSchema),
  Payout: mongoose.model('Payout', PayoutSchema),
};
