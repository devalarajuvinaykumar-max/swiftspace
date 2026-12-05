import { Router } from 'express';
import {
  createRateCard,
  getRateCards,
  updateRateCard,
} from '../controllers/rateCardController';
import { requireAuth, requireRole } from '../middlewares/authMiddleware';
import { validateRequest } from '../middlewares/validateRequest';
import {
  createRateCardSchema,
  getRateCardsSchema,
  updateRateCardSchema,
} from '../validators/rateCardValidator';

const router = Router();

router.get('/', validateRequest(getRateCardsSchema), getRateCards);
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validateRequest(createRateCardSchema),
  createRateCard
);
router.patch(
  '/:id',
  requireAuth,
  requireRole('admin'),
  validateRequest(updateRateCardSchema),
  updateRateCard
);

export default router;

