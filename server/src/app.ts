import express from 'express';
import type { HealthResponse } from '@patient-app/shared';
import { pool } from './db/index';
import { errorHandler } from './middleware/errorHandler';
import { sessionMiddleware } from './middleware/session';
import { authRouter } from './routes/auth';
import { patientRouter } from './routes/patients';

export const app = express();
app.disable('x-powered-by');
// Needed for secure cookies and client IPs behind a single load balancer.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  let body: HealthResponse = { status: 'ok', database: 'up' };
  try {
    await pool.query('select 1');
  } catch {
    body = { status: 'error', database: 'down' };
  }
  res.status(body.status === 'ok' ? 200 : 503).json(body);
});

app.use(sessionMiddleware);
app.use('/api/auth', authRouter);
app.use('/api/patients', patientRouter);
app.use(errorHandler);
