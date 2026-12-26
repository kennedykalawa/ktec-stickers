import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'stickers');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function parseCloudinaryUrl(url) {
  if (!url) return null;
  const match = url.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  if (!match) return null;
  return { apiKey: match[1], apiSecret: match[2], cloudName: match[3] };
}

/**
 * Uses memory storage when CLOUDINARY_URL is configured (for ephemeral cloud hosts),
 * and falls back to local disk storage during local development.
 */
const storage = env.cloudinaryUrl
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, UPLOAD_DIR);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname || '.png') || '.png';
        const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        cb(null, `sticker-${unique}${ext}`);
      },
    });

function fileFilter(_req, file, cb) {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('Only PNG, JPEG, and WEBP images are allowed');
    err.status = 400;
    cb(err);
  }
}

export const stickerUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
});

/**
 * Persists an uploaded image either to local disk or to Cloudinary via signed REST upload.
 * Returns a relative `/uploads/...` path locally or an HTTPS URL in cloud mode.
 */
export async function persistUploadedImage(file) {
  const creds = parseCloudinaryUrl(env.cloudinaryUrl);
  if (!creds) {
    return `/uploads/stickers/${file.filename}`;
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'ktec-stickers';
  const signatureBase = `folder=${folder}&timestamp=${timestamp}${creds.apiSecret}`;
  const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

  const formData = new FormData();
  formData.append('file', new Blob([file.buffer], { type: file.mimetype }), file.originalname || 'sticker.png');
  formData.append('api_key', creds.apiKey);
  formData.append('timestamp', String(timestamp));
  formData.append('folder', folder);
  formData.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${creds.cloudName}/image/upload`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok || !data.secure_url) {
    const err = new Error(data.error?.message || 'Cloudinary upload failed');
    err.status = 502;
    throw err;
  }
  return data.secure_url;
}
