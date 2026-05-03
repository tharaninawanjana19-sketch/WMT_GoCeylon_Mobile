const User = require('../models/User');
const Activity = require('../models/Activity');
const Event = require('../models/Event');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const { AdminAction } = require('../models/Misc');
const asyncHandler = require('../middleware/asyncHandler');
const { sendResponse, sendPaginatedResponse, getPagination } = require('../utils/helpers');

// ─── @route  GET /api/v1/admin/dashboard ──────────────────────────────────────
exports.getDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

  const [
    totalUsers,
    totalProviders,
    totalActivities,
    totalEvents,
    totalBookings,
    monthlyRevenue,
    pendingReviews,
    pendingProviders,
    recentBookings,
  ] = await Promise.all([
    User.countDocuments({ role: 'tourist' }),
    User.countDocuments({ role: 'provider' }),
    Activity.countDocuments({ status: 'active' }),
    Event.countDocuments({ status: 'published' }),
    Booking.countDocuments(),
    Payment.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: startOfMonth } } },
      { $group: { _id: null, total: { $sum: '$amount' }, commission: { $sum: '$commissionAmount' } } },
    ]),
    Review.countDocuments({ status: 'pending' }),
    // ProviderVerification pending count
    require('../models/ProviderVerification').countDocuments({ status: 'pending' }),
    Booking.find()
      .populate('tourist', 'firstName lastName')
      .populate('activity', 'title')
      .populate('event', 'title')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const revenue = monthlyRevenue[0] || { total: 0, commission: 0 };

  return sendResponse(res, 200, true, 'Dashboard data.', {
    data: {
      stats: {
        totalUsers,
        totalProviders,
        totalActivities,
        totalEvents,
        totalBookings,
        pendingReviews,
        pendingProviders,
        monthlyRevenue: revenue.total,
        monthlyCommission: revenue.commission,
      },
      recentBookings,
    },
  });
});

// ─── @route  GET /api/v1/admin/users ──────────────────────────────────────────
exports.getAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const { role, isActive, isBanned, search } = req.query;
  const query = {};

  if (role) query.role = role;
  if (isActive !== undefined) query.isActive = isActive === 'true';
  if (isBanned !== undefined) query.isBanned = isBanned === 'true';
  if (search) {
    query.$or = [
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(query),
  ]);

  return sendPaginatedResponse(res, users, total, page, limit, 'Users fetched.');
});

// ─── @route  PUT /api/v1/admin/users/:id/action ───────────────────────────────
exports.adminUserAction = asyncHandler(async (req, res) => {
  const { action, reason } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) return sendResponse(res, 404, false, 'User not found.');

  const validActions = ['ban', 'unban', 'deactivate', 'activate', 'make_admin', 'make_tourist'];
  if (!validActions.includes(action)) {
    return sendResponse(res, 400, false, 'Invalid action.');
  }

  const updates = {};
  if (action === 'ban') updates.isBanned = true;
  if (action === 'unban') updates.isBanned = false;
  if (action === 'deactivate') updates.isActive = false;
  if (action === 'activate') updates.isActive = true;
  if (action === 'make_admin') updates.role = 'admin';
  if (action === 'make_tourist') updates.role = 'tourist';

  await User.findByIdAndUpdate(req.params.id, updates);

  await AdminAction.create({
    admin: req.user.id,
    targetType: 'user',
    targetId: req.params.id,
    action,
    reason,
  });

  return sendResponse(res, 200, true, `User ${action} successful.`);
});

// ─── @route  GET /api/v1/admin/analytics ──────────────────────────────────────
exports.getAnalytics = asyncHandler(async (req, res) => {
  const { period = '30' } = req.query;
  const days = parseInt(period);
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [
    bookingsByDay,
    revenueByDay,
    topActivities,
    userGrowth,
    bookingStatusBreakdown,
  ] = await Promise.all([
    Booking.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Payment.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          revenue: { $sum: '$amount' },
          commission: { $sum: '$commissionAmount' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Activity.find({ status: 'active' })
      .sort({ 'stats.totalBookings': -1 })
      .limit(10)
      .select('title stats pricing'),
    User.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  return sendResponse(res, 200, true, 'Analytics fetched.', {
    data: {
      bookingsByDay,
      revenueByDay,
      topActivities,
      userGrowth,
      bookingStatusBreakdown,
    },
  });
});

// ─── @route  GET /api/v1/admin/actions ────────────────────────────────────────
exports.getAdminActions = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);

  const [actions, total] = await Promise.all([
    AdminAction.find()
      .populate('admin', 'firstName lastName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AdminAction.countDocuments(),
  ]);

  return sendPaginatedResponse(res, actions, total, page, limit, 'Admin actions fetched.');
});
