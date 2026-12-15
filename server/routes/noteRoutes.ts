import { Router } from 'express';
import {
  createNote,
  deleteNote,
  getNoteById,
  getNotes,
  updateNote,
} from '../controllers/noteController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

// Protect every notes endpoint with JWT authentication middleware
router.use(requireAuth);

router.post('/', createNote);
router.get('/', getNotes);
router.get('/:id', getNoteById);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);

export default router;
