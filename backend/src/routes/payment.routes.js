const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

const {
  processPayment, getMyTransactions, getProviderTransactions,
  getInvoice, refundPayment, getPayoutSummary,
} = require('../controllers/paymentController');

router.post('/process', protect, authorize('tourist'), processPayment);
router.get('/my-transactions', protect, getMyTransactions);
router.get('/provider/transactions', protect, authorize('provider', 'admin'), getProviderTransactions);
router.get('/provider/payout-summary', protect, authorize('provider', 'admin'), getPayoutSummary);
router.get('/invoices/:id', protect, getInvoice);
router.post('/:id/refund', protect, authorize('admin'), refundPayment);

module.exports = router;
