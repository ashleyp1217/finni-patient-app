import argon2 from 'argon2';
import { eq } from 'drizzle-orm';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { loginSchema } from '@patient-app/shared';
import { db } from '../db/index';
import { providers } from '../db/schema';
import { requireAuth } from '../middleware/requireAuth';
import { SESSION_COOKIE } from '../middleware/session';

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { error: { message: 'Too many attempts. Try again later.' } },
});

// Verified when the email is unknown, so both failures take similar time.
const dummyHash = argon2.hash('not-a-real-password');

authRouter.post('/login', loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { message: 'Enter a valid email and password' } });
    return;
  }
  const { email, password } = parsed.data;
  const [provider] = await db.select().from(providers).where(eq(providers.email, email));
  const valid = await argon2.verify(provider?.passwordHash ?? (await dummyHash), password);

  if (!provider || !valid) {
    res.status(401).json({ error: { message: 'Incorrect email or password' } });
    return;
  }

  // A new session ID on login prevents session fixation.
  await new Promise<void>((resolve, reject) =>
    req.session.regenerate((err) => (err ? reject(err) : resolve())),
  );
  req.session.providerId = provider.id;
  res.json({ id: provider.id, email: provider.email, name: provider.name });
});

authRouter.post('/logout', async (req, res) => {
  await new Promise<void>((resolve, reject) =>
    req.session.destroy((err) => (err ? reject(err) : resolve())),
  );
  res.clearCookie(SESSION_COOKIE).status(204).end();
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const [provider] = await db
    .select({ id: providers.id, email: providers.email, name: providers.name })
    .from(providers)
    .where(eq(providers.id, req.session.providerId!));
  if (!provider) {
    res.status(401).json({ error: { message: 'Not logged in' } });
    return;
  }
  res.json(provider);
});
