import { Router } from 'express';
import { adminListBookings } from '../controllers/bookingController';
import { requireAuth, requireRole } from '../middlewares/authMiddleware';
import { validateRequest } from '../middlewares/validateRequest';
import { adminListBookingsSchema } from '../validators/bookingValidator';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', validateRequest(adminListBookingsSchema), adminListBookings);

export default router;

