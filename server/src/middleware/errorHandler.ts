import type { ErrorRequestHandler } from 'express';

export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const status = typeof err.status === 'number' ? err.status : 500;
  if (status >= 500) {
    // Error messages can contain query values, so log only safe fields.
    const code = err.cause?.code ?? err.code ?? '';
    console.error(`${req.method} ${req.baseUrl}${req.path} failed: ${err.name} ${code}`);
  }
  res.status(status).json({
    error: { message: status >= 500 ? 'Something went wrong' : 'Invalid request' },
  });
};
