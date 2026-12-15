import bcrypt from 'bcryptjs';
import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { User } from '../models/User.ts';
import {
  clearAuthCookie,
  sanitizeString,
  setAuthCookie,
  signAuthToken,
} from '../utils/authUtils.ts';

const BCRYPT_SALT_ROUNDS = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function serializeUser(user: {
  _id: { toString(): string };
  name: string;
  email: string;
  createdAt: Date;
}) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function signup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Request body is required.' });
      return;
    }

    const name = sanitizeString(body.name);
    const email = sanitizeString(body.email).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Name must be between 2 and 80 characters.' });
      return;
    }

    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const existingUser = await User.exists({ email });
    if (existingUser) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
    });

    setAuthCookie(req, res, token);

    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Request body is required.' });
      return;
    }

    const email = sanitizeString(body.email).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!EMAIL_REGEX.test(email) || !password) {
      res.status(400).json({ error: 'Please provide both a valid email and password.' });
      return;
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken({
      userId: user._id.toString(),
      email: user.email,
    });

    setAuthCookie(req, res, token);

    res.status(200).json({
      message: 'Signed in successfully.',
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
      return;
    }

    const user = await User.findById(req.userId);
    if (!user) {
      clearAuthCookie(req, res);
      res.status(401).json({ error: 'Account not found.', code: 'TOKEN_INVALID' });
      return;
    }

    res.status(200).json({
      user: serializeUser(user),
      token: req.authToken,
    });
  } catch (err) {
    next(err);
  }
}

export function logout(req: Request, res: Response): void {
  clearAuthCookie(req, res);
  res.status(200).json({ message: 'Signed out successfully.' });
}
