import { Router } from 'express';
import {
  getMyDesignerProfile,
  searchDesigners,
  upsertMyDesignerProfile,
} from '../controllers/designerController';
import { requireAuth, requireRole } from '../middlewares/authMiddleware';
import { validateRequest } from '../middlewares/validateRequest';
import {
  searchDesignersSchema,
  upsertDesignerProfileSchema,
} from '../validators/designerValidator';

const router = Router();

router.get('/', validateRequest(searchDesignersSchema), searchDesigners);
router.get('/profile/me', requireAuth, requireRole('designer'), getMyDesignerProfile);
router.post(
  '/profile',
  requireAuth,
  requireRole('designer'),
  validateRequest(upsertDesignerProfileSchema),
  upsertMyDesignerProfile
);

export default router;

