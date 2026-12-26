import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { env } from './shared/config/env.js';
import { pingDatabase } from './shared/config/db.js';
import { errorHandler, notFoundHandler } from './shared/middleware/error-handler.js';
import { authRouter } from './features/auth/auth.routes.js';
import { stickersRouter } from './features/stickers/stickers.routes.js';
import { sheetsRouter } from './features/sheets/sheets.routes.js';

export function createApp() {
  const app = express();
