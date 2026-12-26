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

const storage = env.cloudinaryUrl
  ? multer.memoryStorage()
  : multer.diskStorage({
