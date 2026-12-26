import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { env } from './shared/config/env.js';
import { pingDatabase } from './shared/config/db.js';
import { errorHandler, notFoundHandler } from './shared/middleware/error-handler.js';
import { authRouter } from './features/auth/auth.routes.js';
import { auditRouter } from './features/audit/audit.routes.js';
import { stickersRouter } from './features/stickers/stickers.routes.js';
import { sheetsRouter } from './features/sheets/sheets.routes.js';
import { systemRouter } from './features/system/system.routes.js';

/**
 * Creates and configures the Express modular monolith application.
 * Security headers and no-store cache rules are applied before any route handlers.
 */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });

  // Prevent browsers from caching admin or order API responses.
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json({ limit: '20mb' }));
  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

  app.get('/api/health', async (_req, res) => {
