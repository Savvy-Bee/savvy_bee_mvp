import express, { type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import type { Db } from './db';
import type { Providers } from './providers/types';
import { ProviderError } from './providers/types';
import { env } from './config';
import { HttpError } from './util';
import { requireUser } from './auth';
import { authRoutes } from './routes/auth';
import { meRoutes } from './routes/me';
import { kycRoutes } from './routes/kyc';
import { walletRoutes } from './routes/wallet';
import { bankRoutes } from './routes/banks';
import { transferRoutes } from './routes/transfers';
import { billRoutes } from './routes/bills';
import { goalRoutes } from './routes/goals';
import { miscRoutes } from './routes/misc';
import { investRoutes } from './routes/invest';
import { webhookRoutes } from './routes/webhooks';
import { nahlRoutes } from './routes/nahl';
import type { NahlModel } from './nahl/answer';

export function createApp(db: Db, p: Providers, nahl: NahlModel | null = null) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));
  app.use((req, res, next) => {
    res.setHeader('access-control-allow-origin', env.corsOrigin);
    res.setHeader('access-control-allow-headers', 'authorization, content-type, idempotency-key');
    res.setHeader('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  app.get('/health', (_req, res) => res.json({ ok: true, providers: env.providers, nahl: nahl ? nahl.name : 'rules' }));
  app.use('/webhooks', webhookRoutes(db, p));
  app.use('/v1/auth', authRoutes(db, p));

  const auth = requireUser(db);
  app.use('/v1/me', auth, meRoutes(db));
  app.use('/v1/kyc', auth, kycRoutes(db, p));
  app.use('/v1/wallet', auth, walletRoutes(db, p));
  app.use('/v1/banks', auth, bankRoutes(db, p));
  app.use('/v1/transfers', auth, transferRoutes(db, p));
  app.use('/v1/bills', auth, billRoutes(db, p));
  app.use('/v1/goals', auth, goalRoutes(db));
  app.use('/v1/invest', auth, investRoutes(db));
  app.use('/v1/nahl', auth, nahlRoutes(db, nahl));
  app.use('/v1', auth, miscRoutes(db));

  // One error shape for the app: { error: { code, message, ...extra } }
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: { code: err.code, message: err.message, ...err.extra } });
    if (err instanceof ZodError) return res.status(400).json({ error: { code: 'invalid', message: err.issues[0]?.message ?? 'Invalid request', issues: err.issues } });
    if (err instanceof ProviderError) return res.status(502).json({ error: { code: err.code, message: err.message } });
    console.error(err);
    res.status(500).json({ error: { code: 'internal', message: 'Something went wrong on our side' } });
  });
  return app;
}
