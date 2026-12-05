import { Router } from 'express';
import {
  adminListDesigners,
  adminUpdateDesignerStatus,
} from '../controllers/designerController';
import { requireAuth, requireRole } from '../middlewares/authMiddleware';
import { validateRequest } from '../middlewares/validateRequest';
import {
  adminListDesignersSchema,
  adminUpdateDesignerStatusSchema,
} from '../validators/designerValidator';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', validateRequest(adminListDesignersSchema), adminListDesigners);
router.patch(
  '/:id/status',
  validateRequest(adminUpdateDesignerStatusSchema),
  adminUpdateDesignerStatus
);

export default router;

