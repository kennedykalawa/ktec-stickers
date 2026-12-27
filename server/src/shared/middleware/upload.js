import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { pool } from '../config/db.js';
import { env } from '../config/env.js';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'stickers');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function parseCloudinaryUrl(url) {
  if (!url) return null;
  const match = url.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  if (!match) return null;
  return { apiKey: match[1], apiSecret: match[2], cloudName: match[3] };
}

const useMemory = Boolean(env.cloudinaryUrl || env.storageMode === 'db');

/**
 * Uses memory storage when saving to MySQL (STORAGE_MODE=db) or Cloudinary,
 * and falls back to local disk storage during local development.
 */
const storage = useMemory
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

let storedImagesReady = false;
const imageCache = new Map();
const MAX_CACHED_IMAGES = 120;

async function ensureStoredImagesTable() {
  if (storedImagesReady) return;
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS stored_images (
      id VARCHAR(40) PRIMARY KEY,
      mime_type VARCHAR(64) NOT NULL,
      data MEDIUMBLOB NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  storedImagesReady = true;
}

export async function getStoredImageById(id) {
  if (imageCache.has(id)) {
    return imageCache.get(id);
  }
  await ensureStoredImagesTable();
  const [rows] = await pool.execute(
    'SELECT mime_type, data FROM stored_images WHERE id = ? LIMIT 1',
    [id],
  );
  const row = rows[0] || null;
  if (row) {
    if (imageCache.size >= MAX_CACHED_IMAGES) {
      const oldestKey = imageCache.keys().next().value;
      imageCache.delete(oldestKey);
    }
    imageCache.set(id, row);
  }
  return row;
}

/**
 * Verifies magic bytes so attackers cannot upload disguised scripts or executables
 * by spoofing the HTTP Content-Type header.
 */
function hasValidImageMagicBytes(buffer) {
  if (!buffer || buffer.length < 12) return false;
  const isPng =
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  return isPng || isJpeg || isWebp;
}

/**
 * Persists an uploaded image to Cloudinary, MySQL MEDIUMBLOB (STORAGE_MODE=db),
 * or local disk depending on environment configuration.
 */
export async function persistUploadedImage(file) {
  if (file.buffer && !hasValidImageMagicBytes(file.buffer)) {
    const err = new Error('Invalid image file signature');
    err.status = 400;
    throw err;
  }
  const creds = parseCloudinaryUrl(env.cloudinaryUrl);
  if (creds) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'ktec-stickers';
    const signatureBase = `folder=${folder}&timestamp=${timestamp}${creds.apiSecret}`;
    const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

    const formData = new FormData();
    formData.append(
      'file',
      new Blob([file.buffer], { type: file.mimetype }),
      file.originalname || 'sticker.png',
    );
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

  if (env.storageMode === 'db') {
    await ensureStoredImagesTable();
    const id = `img_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    await pool.execute('INSERT INTO stored_images (id, mime_type, data) VALUES (?, ?, ?)', [
      id,
      file.mimetype,
      file.buffer,
    ]);
    return `/api/stickers/files/${id}`;
  }

  return `/uploads/stickers/${file.filename}`;
}
