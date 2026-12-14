import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 3000,
});

// Without this handler, a dropped idle connection would crash the server.
pool.on('error', (err) => console.error('Database pool error:', err.message));

export const db = drizzle({ client: pool });
