import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User } from '../models/User.ts';
import { AUTH_COOKIE_NAME, clearAuthCookie, parseCookies, verifyAuthToken } from '../utils/authUtils.ts';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  userEmail?: string;
  authToken?: string;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function isSameOriginOrCustomHeader(req: Request): boolean {
  // Custom header added by SPA fetch requests cannot be sent cross-origin without CORS preflight
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
    return true;
  }

  const origin = req.headers.origin;
  if (!origin) return false;

  try {
    const originHost = new URL(origin).host;
    const forwardedHost = req.headers['x-forwarded-host'];
    const expectedHost = (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) || req.headers.host;
    return Boolean(expectedHost && originHost === expectedHost);
  } catch {
    return false;
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    let token: string | undefined;
    let source: 'bearer' | 'cookie' | null = null;

    const authHeader = req.headers.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
      const extracted = authHeader.slice(7).trim();
      if (extracted) {
        token = extracted;
        source = 'bearer';
      }
    }

    if (!token) {
      const cookies = parseCookies(req.headers.cookie);
      if (cookies[AUTH_COOKIE_NAME]) {
        // CSRF protection for cookie-authenticated state-changing requests
        if (MUTATING_METHODS.has(req.method.toUpperCase()) && !isSameOriginOrCustomHeader(req)) {
          res.status(403).json({
            error: 'Cross-origin request rejected',
            code: 'CSRF_REJECTED',
          });
          return;
        }
        token = cookies[AUTH_COOKIE_NAME];
        source = 'cookie';
      }
    }

    if (!token) {
      res.status(401).json({
        error: 'Authentication required. Please sign in to continue.',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    const decoded = verifyAuthToken(token);

    if (!mongoose.Types.ObjectId.isValid(decoded.userId)) {
      if (source === 'cookie') clearAuthCookie(req, res);
      res.status(401).json({
        error: 'Invalid authentication token.',
        code: 'TOKEN_INVALID',
      });
      return;
    }

    const exists = await User.exists({ _id: decoded.userId });
    if (!exists) {
      if (source === 'cookie') clearAuthCookie(req, res);
      res.status(401).json({
        error: 'Your account session is no longer valid. Please sign in again.',
        code: 'TOKEN_INVALID',
      });
      return;
    }

    req.userId = decoded.userId;
    req.userEmail = decoded.email;
    req.authToken = token;
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      clearAuthCookie(req, res);
      res.status(401).json({
        error: 'Your session has expired. Please sign in again.',
        code: 'TOKEN_EXPIRED',
      });
      return;
    }

    clearAuthCookie(req, res);
    res.status(401).json({
      error: 'Invalid or expired authentication token.',
      code: 'TOKEN_INVALID',
    });
  }
}
