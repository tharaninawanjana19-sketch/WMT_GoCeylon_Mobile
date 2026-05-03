const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

const {
  createBooking, getMyBookings, getBooking, cancelBooking,
  confirmBooking, checkAvailability, getProviderBookings,
} = require('../controllers/bookingController');

router.get('/check-availability', checkAvailability);
router.post('/', protect, authorize('tourist'), createBooking);
router.get('/my-bookings', protect, getMyBookings);
router.get('/provider', protect, authorize('provider', 'admin'), getProviderBookings);
router.get('/:id', protect, getBooking);
router.put('/:id/cancel', protect, cancelBooking);
router.put('/:id/confirm', protect, authorize('provider', 'admin'), confirmBooking);

module.exports = router;
