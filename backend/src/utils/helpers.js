/**
 * Standard API response helper
 */
const sendResponse = (res, statusCode, success, message, data = {}, meta = {}) => {
  const response = { success, message, ...data };
  if (Object.keys(meta).length > 0) response.meta = meta;
  return res.status(statusCode).json(response);
};

/**
 * Send a paginated response
 */
const sendPaginatedResponse = (res, data, total, page, limit, message = 'Success') => {
  const totalPages = Math.ceil(total / limit);
  return res.status(200).json({
    success: true,
    message,
    data,
    meta: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  });
};

/**
 * Parse pagination params from query string
 */
const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

/**
 * Build a geo query for MongoDB $nearSphere
 */
const buildGeoQuery = (lat, lng, maxDistanceKm = 50) => ({
  $nearSphere: {
    $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
    $maxDistance: maxDistanceKm * 1000, // meters
  },
});

/**
 * Generate a random 6-digit OTP
 */
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

module.exports = {
  sendResponse,
  sendPaginatedResponse,
  getPagination,
  buildGeoQuery,
  generateOTP,
};
