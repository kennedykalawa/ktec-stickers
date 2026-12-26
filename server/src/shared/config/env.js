import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'sticker_shop',
    ssl: process.env.DB_SSL === 'true',
  },
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  whatsappNumber: process.env.WHATSAPP_BUSINESS_NUMBER || '254700000000',
  publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://localhost:5000',
  cloudinaryUrl: process.env.CLOUDINARY_URL || '',
  storageMode: process.env.STORAGE_MODE || (process.env.DB_SSL === 'true' ? 'db' : 'local'),
};
