import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';

interface ErrorWithStatus extends Error {
  statusCode?: number;
  code?: number | string;
  type?: string;
}

export function errorMiddleware(
  err: ErrorWithStatus,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (res.headersSent) {
    return;
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Malformed JSON payload.' });
    return;
  }

  // Payload too large
  if (err.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request payload is too large.' });
    return;
  }

  // Mongoose validation error
  if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message);
    res.status(400).json({
      error: messages[0] || 'Validation failed.',
      details: messages,
    });
    return;
  }

  // Mongoose invalid ObjectId cast error
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: 'Invalid resource identifier.' });
    return;
  }

  // MongoDB duplicate key error (e.g., unique email)
  if (err.code === 11000) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const statusCode = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
  if (statusCode >= 500) {
    console.error('[Server Error]', err.message);
  }

  res.status(statusCode).json({
    error: statusCode >= 500 ? 'Something went wrong on the server. Please try again.' : err.message,
  });
}
