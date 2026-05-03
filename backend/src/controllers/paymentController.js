const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const { Invoice, Payout } = require('../models/Financial');
const ProviderVerification = require('../models/ProviderVerification');
const asyncHandler = require('../middleware/asyncHandler');
const { sendResponse, sendPaginatedResponse, getPagination } = require('../utils/helpers');
const { Notification } = require('../models/Misc');

// ─── Mock Payment Gateway ─────────────────────────────────────────────────────
const mockProcessPayment = async ({ amount, cardLastFour, cardBrand }) => {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 500));
  // Simulate 95% success rate
  const success = Math.random() > 0.05;
  return {
    success,
    gatewayTransactionId: 'MOCK-' + Date.now(),
    message: success ? 'Payment authorized' : 'Card declined',
  };
};

// ─── @route  POST /api/v1/payments/process ────────────────────────────────────
exports.processPayment = asyncHandler(async (req, res) => {
  const { bookingId, paymentMethod, cardLastFour, cardBrand } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) return sendResponse(res, 404, false, 'Booking not found.');
  if (booking.tourist.toString() !== req.user.id) {
    return sendResponse(res, 403, false, 'Not authorized.');
  }
  if (booking.status === 'cancelled') {
    return sendResponse(res, 400, false, 'Cannot pay for a cancelled booking.');
  }

  // Get provider's commission rate
  const provVerification = await ProviderVerification.findOne({ user: booking.provider });
  const commissionRate = provVerification?.commissionRate ?? 10;
  const commissionAmount = (booking.totalAmount * commissionRate) / 100;
  const providerAmount = booking.totalAmount - commissionAmount;

  // Mock gateway
  const gatewayResult = await mockProcessPayment({
    amount: booking.totalAmount,
    cardLastFour,
    cardBrand,
  });

  const payment = await Payment.create({
    tourist: req.user.id,
    provider: booking.provider,
    booking: bookingId,
    amount: booking.totalAmount,
    currency: booking.currency || 'LKR',
    commissionRate,
    commissionAmount,
    providerAmount,
    paymentMethod: paymentMethod || 'card',
    cardLastFour,
    cardBrand,
    gatewayTransactionId: gatewayResult.gatewayTransactionId,
    status: gatewayResult.success ? 'completed' : 'failed',
    failureReason: gatewayResult.success ? undefined : gatewayResult.message,
    processedAt: new Date(),
    ipAddress: req.ip,
  });

  if (gatewayResult.success) {
    // Update booking
    booking.payment = payment._id;
    booking.status = 'confirmed';
    booking.confirmedAt = new Date();
    booking.providerAmount = providerAmount;
    booking.platformFee = commissionAmount;
    await booking.save();

    // Generate invoice
    const invoiceNumber = 'INV-' + Date.now();
    const invoice = await Invoice.create({
      invoiceNumber,
      payment: payment._id,
      booking: bookingId,
      tourist: req.user.id,
      items: [
        {
          description: `Booking ${booking.bookingReference}`,
          quantity: booking.numberOfParticipants,
          unitPrice: booking.pricePerPerson,
          total: booking.totalAmount,
        },
      ],
      subtotal: booking.totalAmount,
      totalAmount: booking.totalAmount,
      status: 'paid',
      paidAt: new Date(),
    });

    payment.invoiceNumber = invoiceNumber;
    await payment.save();

    // Notify tourist
    await Notification.create({
      recipient: req.user.id,
      type: 'payment_received',
      title: '💳 Payment Successful',
      body: `Payment of LKR ${booking.totalAmount.toLocaleString()} confirmed. Booking: ${booking.bookingReference}`,
      data: { paymentId: payment._id, invoiceId: invoice._id },
    });

    // Notify provider
    await Notification.create({
      recipient: booking.provider,
      type: 'payment_received',
      title: '💰 Payment Received',
      body: `Payment received for booking ${booking.bookingReference}. You'll receive LKR ${providerAmount.toLocaleString()}.`,
    });
  }

  return sendResponse(res, gatewayResult.success ? 200 : 402, gatewayResult.success, gatewayResult.message, {
    data: payment,
  });
});

// ─── @route  GET /api/v1/payments/my-transactions ─────────────────────────────
exports.getMyTransactions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { status } = req.query;
  const query = { tourist: req.user.id };
  if (status) query.status = status;

  const [payments, total] = await Promise.all([
    Payment.find(query)
      .populate('booking', 'bookingReference bookingDate bookingType')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Payment.countDocuments(query),
  ]);

  return sendPaginatedResponse(res, payments, total, page, limit, 'Transactions fetched.');
});

// ─── @route  GET /api/v1/payments/provider/transactions ───────────────────────
exports.getProviderTransactions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [payments, total] = await Promise.all([
    Payment.find({ provider: req.user.id, status: 'completed' })
      .populate('booking', 'bookingReference')
      .populate('tourist', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Payment.countDocuments({ provider: req.user.id, status: 'completed' }),
  ]);

  const totalRevenue = await Payment.aggregate([
    { $match: { provider: req.user._id, status: 'completed' } },
    { $group: { _id: null, total: { $sum: '$providerAmount' }, count: { $sum: 1 } } },
  ]);

  return res.status(200).json({
    success: true,
    message: 'Provider transactions.',
    data: payments,
    summary: totalRevenue[0] || { total: 0, count: 0 },
    meta: { total, page: Number(page), limit: Number(limit) },
  });
});

// ─── @route  GET /api/v1/payments/invoices/:id ────────────────────────────────
exports.getInvoice = asyncHandler(async (req, res) => {
  const invoice = await Invoice.findById(req.params.id)
    .populate('tourist', 'firstName lastName email')
    .populate('booking', 'bookingReference bookingDate')
    .populate('payment', 'transactionId paymentMethod cardLastFour');

  if (!invoice) return sendResponse(res, 404, false, 'Invoice not found.');
  if (invoice.tourist._id.toString() !== req.user.id && req.user.role !== 'admin') {
    return sendResponse(res, 403, false, 'Not authorized.');
  }

  return sendResponse(res, 200, true, 'Invoice fetched.', { data: invoice });
});

// ─── @route  POST /api/v1/payments/:id/refund ─────────────────────────────────
exports.refundPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) return sendResponse(res, 404, false, 'Payment not found.');
  if (payment.status !== 'completed') {
    return sendResponse(res, 400, false, 'Only completed payments can be refunded.');
  }

  payment.status = 'refunded';
  payment.refund = {
    amount: req.body.amount || payment.amount,
    reason: req.body.reason,
    processedAt: new Date(),
    transactionId: 'REFUND-' + Date.now(),
  };
  await payment.save();

  // Update booking
  await Booking.findByIdAndUpdate(payment.booking, { status: 'refunded' });

  return sendResponse(res, 200, true, 'Refund processed.', { data: payment });
});

// ─── @route  GET /api/v1/payments/provider/payout-summary ────────────────────
exports.getPayoutSummary = asyncHandler(async (req, res) => {
  const summary = await Payment.aggregate([
    { $match: { provider: req.user._id, status: 'completed' } },
    {
      $group: {
        _id: null,
        totalEarnings: { $sum: '$providerAmount' },
        totalTransactions: { $sum: 1 },
        totalCommission: { $sum: '$commissionAmount' },
      },
    },
  ]);

  const payouts = await Payout.find({ provider: req.user.id }).sort({ createdAt: -1 }).limit(10);

  return sendResponse(res, 200, true, 'Payout summary.', {
    data: {
      summary: summary[0] || { totalEarnings: 0, totalTransactions: 0, totalCommission: 0 },
      payouts,
    },
  });
});
