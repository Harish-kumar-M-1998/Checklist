// src/routes/checklistRoutes.ts
import { Router } from 'express';
import { 
  getChecklistItems, 
  createChecklistItem, 
  updateChecklistItem, 
  deleteChecklistItem,
  getChecklistStats
} from '../controllers/checklistController';
import { authenticateToken } from '../middleware/auth';
import { validateChecklistItem } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(authenticateToken);

// Checklist item routes
router.get('/', getChecklistItems);
router.post('/', validateChecklistItem, createChecklistItem);
router.put('/:id', updateChecklistItem);
router.delete('/:id', deleteChecklistItem);

// Statistics route
router.get('/stats', getChecklistStats);

export default router;