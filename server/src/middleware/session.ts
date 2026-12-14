import connectPgSimple from 'connect-pg-simple';
import session from 'express-session';
import { pool } from '../db/index';

declare module 'express-session' {
  interface SessionData {
    providerId?: string;
  }
}

const secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 32) {
  throw new Error('SESSION_SECRET must be set to at least 32 characters');
}

const PgStore = connectPgSimple(session);

export const SESSION_COOKIE = 'sid';

export const sessionMiddleware = session({
  name: SESSION_COOKIE,
  secret,
  store: new PgStore({ pool, tableName: 'session' }),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000,
  },
});
