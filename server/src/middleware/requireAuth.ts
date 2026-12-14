import type { RequestHandler } from 'express';

export const requireAuth: RequestHandler = (req, res, next) => {
  if (!req.session.providerId) {
    res.status(401).json({ error: { message: 'Not logged in' } });
    return;
  }
  next();
};
