const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');

const {
  getDashboard, getAllUsers, adminUserAction, getAnalytics, getAdminActions,
} = require('../controllers/adminController');

router.use(protect, authorize('admin'));

router.get('/dashboard', getDashboard);
router.get('/analytics', getAnalytics);
router.get('/users', getAllUsers);
router.put('/users/:id/action', adminUserAction);
router.get('/actions', getAdminActions);

module.exports = router;
