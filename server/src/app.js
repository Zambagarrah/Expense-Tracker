import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { createAuthRouter } from './routes/auth.js';
import { createStateRouter } from './routes/state.js';

/**
 * Builds the Express app. Kept separate from index.js so tests can run it
 * on a random port against a test database.
 */
export function createApp({ pool, authLimit = 20 }) {
  const app = express();
  app.disable('x-powered-by');
  // Traefik (Dokploy) sits in front of the app, so trust one proxy hop for the client IP.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: authLimit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
  });

  app.get('/api/health', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', createAuthRouter({ pool, authLimiter }));
  app.use('/api/state', createStateRouter({ pool }));

  app.use((err, req, res, _next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body is not valid JSON.' });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'The data is too large to save.' });
    }
    console.error(err);
    res.status(500).json({ error: 'Something went wrong on the server.' });
  });

  return app;
}
