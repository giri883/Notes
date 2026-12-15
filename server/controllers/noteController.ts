import type { NextFunction, Response } from 'express';
import mongoose from 'mongoose';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { Note } from '../models/Note.ts';
import { escapeRegex, sanitizeString } from '../utils/authUtils.ts';

function serializeNote(note: {
  _id: { toString(): string };
  title: string;
  content: string;
  user: { toString(): string };
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: note._id.toString(),
    title: note.title,
    content: note.content,
    userId: note.user.toString(),
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

export async function createNote(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const title = sanitizeString(body?.title);
    const content = sanitizeString(body?.content);

    if (!title) {
      res.status(400).json({ error: 'Please provide a title for your note.' });
      return;
    }
    if (title.length > 160) {
      res.status(400).json({ error: 'Title cannot exceed 160 characters.' });
      return;
    }
    if (!content) {
      res.status(400).json({ error: 'Please provide content for your note.' });
      return;
    }
    if (content.length > 20000) {
      res.status(400).json({ error: 'Note content cannot exceed 20,000 characters.' });
      return;
    }

    // Never trust userId from req.body — always assign from verified JWT req.userId
    const note = await Note.create({
      title,
      content,
      user: new mongoose.Types.ObjectId(userId),
    });

    res.status(201).json({
      message: 'Note created successfully.',
      note: serializeNote(note),
    });
  } catch (err) {
    next(err);
  }
}

export async function getNotes(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
      return;
    }

    const userObjectId = new mongoose.Types.ObjectId(userId);
    const searchParam = typeof req.query.search === 'string' ? sanitizeString(req.query.search) : '';
    const viewParam = typeof req.query.view === 'string' ? req.query.view : 'all';

    const filter: Record<string, unknown> = { user: userObjectId };

    if (searchParam) {
      const safePattern = new RegExp(escapeRegex(searchParam.slice(0, 120)), 'i');
      filter.$or = [{ title: safePattern }, { content: safePattern }];
    }

    if (viewParam === 'recent') {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      filter.updatedAt = { $gte: sevenDaysAgo };
    }

    const [notes, totalCount] = await Promise.all([
      Note.find(filter).sort({ updatedAt: -1 }),
      Note.countDocuments({ user: userObjectId }),
    ]);

    res.status(200).json({
      notes: notes.map(serializeNote),
      totalCount,
    });
  } catch (err) {
    next(err);
  }
}

export async function getNoteById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
      return;
    }

    const id = req.params.id;
    if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid note ID.' });
      return;
    }

    // Strictly scope query to authenticated user's ID
    const note = await Note.findOne({
      _id: id,
      user: new mongoose.Types.ObjectId(userId),
    });

    if (!note) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    res.status(200).json({ note: serializeNote(note) });
  } catch (err) {
    next(err);
  }
}

export async function updateNote(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
      return;
    }

    const id = req.params.id;
    if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid note ID.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const title = sanitizeString(body?.title);
    const content = sanitizeString(body?.content);

    if (!title) {
      res.status(400).json({ error: 'Please provide a title for your note.' });
      return;
    }
    if (title.length > 160) {
      res.status(400).json({ error: 'Title cannot exceed 160 characters.' });
      return;
    }
    if (!content) {
      res.status(400).json({ error: 'Please provide content for your note.' });
      return;
    }
    if (content.length > 20000) {
      res.status(400).json({ error: 'Note content cannot exceed 20,000 characters.' });
      return;
    }

    // Atomic ownership-enforced update
    const updated = await Note.findOneAndUpdate(
      { _id: id, user: new mongoose.Types.ObjectId(userId) },
      { $set: { title, content } },
      { new: true, runValidators: true },
    );

    if (!updated) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    res.status(200).json({
      message: 'Note updated successfully.',
      note: serializeNote(updated),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteNote(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = req.userId;
    if (!userId) {
      res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
      return;
    }

    const id = req.params.id;
    if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ error: 'Invalid note ID.' });
      return;
    }

    // Atomic ownership-enforced delete
    const deleted = await Note.findOneAndDelete({
      _id: id,
      user: new mongoose.Types.ObjectId(userId),
    });

    if (!deleted) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }

    res.status(200).json({
      message: 'Note deleted successfully.',
      deletedId: deleted._id.toString(),
    });
  } catch (err) {
    next(err);
  }
}
