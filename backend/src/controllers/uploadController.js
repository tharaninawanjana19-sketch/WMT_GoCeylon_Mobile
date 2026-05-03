const { PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { randomUUID } = require('crypto');
const { getR2Client } = require('../config/r2');
const asyncHandler = require('../middleware/asyncHandler');
const { sendResponse } = require('../utils/helpers');

const ALLOWED_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const ALLOWED_SCOPES = ['activity', 'event', 'profile'];
const PRESIGN_EXPIRES_IN = 600; // 10 minutes

/**
 * POST /api/v1/uploads/presign
 * Returns a presigned PUT URL for direct browser-to-R2 upload.
 */
exports.getPresignedUrl = asyncHandler(async (req, res) => {
  const s3 = getR2Client();
  const bucket = process.env.R2_BUCKET;
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL;

  if (!s3 || !bucket || !publicBaseUrl) {
    return sendResponse(res, 400, false, 'R2 storage is not configured.');
  }

  const { scope, fileName, contentType } = req.body;

  if (!scope || !ALLOWED_SCOPES.includes(scope)) {
    return sendResponse(res, 400, false, `Invalid scope. Must be one of: ${ALLOWED_SCOPES.join(', ')}`);
  }

  if (!contentType || !ALLOWED_CONTENT_TYPES.includes(contentType)) {
    return sendResponse(res, 400, false, `Invalid contentType. Must be one of: ${ALLOWED_CONTENT_TYPES.join(', ')}`);
  }

  if (!fileName) {
    return sendResponse(res, 400, false, 'fileName is required.');
  }

  // Build safe file name and object key
  const safeFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const scopeFolder = scope === 'activity' ? 'activities' : scope === 'event' ? 'events' : 'profiles';
  const key = `${scopeFolder}/${req.user.id}/${randomUUID()}-${safeFileName}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: PRESIGN_EXPIRES_IN });
  const publicUrl = `${publicBaseUrl.replace(/\/+$/, '')}/${key}`;

  return sendResponse(res, 200, true, 'Presigned URL generated.', {
    data: {
      uploadUrl,
      publicUrl,
      key,
      expiresInSeconds: PRESIGN_EXPIRES_IN,
    },
  });
});
