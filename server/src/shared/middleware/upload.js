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
