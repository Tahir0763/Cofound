import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { config } from './config.js';
import { db } from './db.js';
import { errorHandler, ApiError } from './http.js';
import { authRouter } from './routes/auth.js';
import { plansRouter } from './routes/plans.js';
import { accountRouter } from './routes/account.js';
import { currentModel } from './agents/gemini.js';
import { CITIES } from './validation.js';
import { seedDemo } from './seed.js';

// Last-resort guard: a background agent must never take the whole server down.
process.on('unhandledRejection', (e) => console.error('[server] unhandled rejection:', e instanceof Error ? e.message : e));

const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(cors({ origin: config.isProd ? false : true, exposedHeaders: ['X-Page-Count', 'Content-Disposition'] }));
app.use(express.json({ limit: '200kb' }));

/** Splash screen (S-01) checks this: database reachable and which AI mode is active. */
app.get('/api/health', (_req, res) => {
  let dbOk = true;
  try {
    db.prepare('SELECT 1').get();
  } catch {
    dbOk = false;
  }
  res.json({
    ok: dbOk,
    db: dbOk,
    ai: { mode: config.aiMode, provider: 'Google Gemini API', model: config.aiMode === 'gemini' ? currentModel() : 'demo data' },
    cities: CITIES,
    time: new Date().toISOString(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/plans', plansRouter);
app.use('/api/me', accountRouter);
app.use('/api', (_req, _res, next) => next(new ApiError(404, 'NOT_FOUND', 'That page of the API does not exist.')));
app.use(errorHandler);

/** In production the API also serves the built React app. */
const here = path.dirname(fileURLToPath(import.meta.url));
// The desktop app (Electron) passes CLIENT_DIST because its files live inside the app package.
const clientDist = process.env.CLIENT_DIST || path.resolve(here, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { maxAge: '1h', index: false }));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// HOST=127.0.0.1 in the desktop app, so the local server is never reachable from the network.
const server = process.env.HOST ? app.listen(config.port, process.env.HOST) : app.listen(config.port);
server.on('listening', () => {
  console.log(`CoFound API on http://localhost:${config.port}`);
  console.log(`AI mode: ${config.aiMode}${config.aiMode === 'gemini' ? ` (${config.geminiModel})` : ' — set GEMINI_API_KEY in server/.env for real agents'}`);
  if (config.jwtSecretIsGenerated) console.warn('JWT_SECRET is not set: using a temporary secret. Sessions end when the server restarts.');
  if (process.env.SEED_DEMO === 'true') seedDemo().catch((e) => console.warn('[seed] failed:', e instanceof Error ? e.message : e));
});
