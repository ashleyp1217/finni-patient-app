import express from 'express';
import type { HealthResponse } from '@patient-app/shared';
import { pool } from './db/index';

export const app = express();
app.disable('x-powered-by');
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
