import { api } from '../config/api';

export type UploadScope = 'activity' | 'event' | 'profile';

interface PresignResponse {
  uploadUrl: string;
  publicUrl: string;
  key: string;
  expiresInSeconds: number;
}

/**
 * Determines the MIME type from a file URI.
 * Falls back to image/jpeg if detection fails.
 */
const getMimeType = (uri: string): string => {
  const ext = uri.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
  };
  return map[ext || ''] || 'image/jpeg';
};

/**
 * Extracts a safe file name from a URI.
 */
const getFileName = (uri: string): string => {
  const parts = uri.split('/');
  return parts[parts.length - 1] || `image-${Date.now()}.jpg`;
};

/**
 * Uploads an image directly to Cloudflare R2 via presigned URL.
 *
 * Steps:
 *  1. Request a presigned URL from the backend.
 *  2. PUT the raw file to R2 using the presigned URL.
 *  3. Return the public URL for storage in the form payload.
 */
export const uploadImageToR2 = async (
  fileUri: string,
  scope: UploadScope,
): Promise<string> => {
  const contentType = getMimeType(fileUri);
  const fileName = getFileName(fileUri);

  // 1. Get presigned URL
  const { data } = await api.post<{ success: boolean; data: PresignResponse }>(
    '/uploads/presign',
    { scope, fileName, contentType },
  );

  const { uploadUrl, publicUrl } = data.data;

  // 2. Fetch the local file as a blob
  const fileResp = await fetch(fileUri);
  const blob = await fileResp.blob();

  // 3. PUT to R2
  await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: blob,
  });

  return publicUrl;
};
