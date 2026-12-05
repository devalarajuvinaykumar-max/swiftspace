import { Router } from 'express';
import {
  createBooking,
  getBookingById,
  getMyBookings,
  updateBookingStatus,
} from '../controllers/bookingController';
import { requireAuth, requireRole } from '../middlewares/authMiddleware';
import { validateRequest } from '../middlewares/validateRequest';
import {
  bookingIdParamSchema,
  createBookingSchema,
  updateBookingStatusSchema,
} from '../validators/bookingValidator';

const router = Router();

router.use(requireAuth);

router.post('/', requireRole('customer'), validateRequest(createBookingSchema), createBooking);
router.get('/my', requireRole('customer', 'designer'), getMyBookings);
router.get('/:id', validateRequest(bookingIdParamSchema), getBookingById);
router.patch(
  '/:id/status',
  requireRole('customer', 'designer'),
  validateRequest(updateBookingStatusSchema),
  updateBookingStatus
);

export default router;

