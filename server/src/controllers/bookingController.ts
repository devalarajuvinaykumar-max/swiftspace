import crypto from 'node:crypto';
import { Request, Response, NextFunction } from 'express';
import { Types } from 'mongoose';
import { Booking, BookingStatus, DesignerProfile, RateCard } from '../models';
import { AppError } from '../utils/AppError';
import { emitBookingEvent } from '../sockets/socketService';

const DEFAULT_SITE_LOCATION = {
  type: 'Point' as const,
  coordinates: [77.5946, 12.9716] as [number, number],
};

const SLA_RESPONSE_WINDOW_MS = 10 * 60 * 1000;

const DESIGNER_TRANSITIONS: Partial<Record<BookingStatus, BookingStatus[]>> = {
  REQUESTED: ['ASSIGNED', 'CANCELLED'],
  ASSIGNED: ['EN_ROUTE', 'ARRIVED', 'IN_CONSULTATION', 'CANCELLED'],
  EN_ROUTE: ['ARRIVED', 'IN_CONSULTATION', 'CANCELLED'],
  ARRIVED: ['IN_CONSULTATION', 'CANCELLED'],
  IN_CONSULTATION: ['COMPLETED'],
};

const CUSTOMER_CANCELLABLE_STATUSES: BookingStatus[] = [
  'REQUESTED',
  'DISPATCHING',
  'ASSIGNED',
  'EN_ROUTE',
  'ARRIVED',
];

const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  'REQUESTED',
  'DISPATCHING',
  'ASSIGNED',
  'EN_ROUTE',
  'ARRIVED',
  'IN_CONSULTATION',
  'QUOTED',
  'APPROVED_FOR_EXECUTION',
];

function generateBookingCode(): string {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SWF-${random}`;
}

function generateOtp(): string {
  return String(crypto.randomInt(1000, 10000));
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractId(ref: unknown): string | null {
  if (!ref) return null;
  if (typeof ref === 'string') return ref;
  if (typeof ref === 'object' && '_id' in ref && ref._id) {
    return String(ref._id);
  }
  return String(ref);
}

export const createBooking = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const {
      designerId,
      city,
      siteAddress,
      roomsSelected,
      stylePreference,
      indicativeBudget,
      siteLocation,
    } = req.body;

    // Allow passing either DesignerProfile.userId or DesignerProfile._id
    const designerProfile = await DesignerProfile.findOne({
      $or: [{ userId: designerId }, { _id: designerId }],
    }).populate('userId', 'fullName email phone isActive');

    if (!designerProfile) {
      throw new AppError('Designer not found', 404, 'DESIGNER_NOT_FOUND');
    }

    const designerUser = designerProfile.userId as unknown as {
      _id: Types.ObjectId;
      isActive?: boolean;
    };

    if (designerUser?.isActive === false) {
      throw new AppError('Designer account is inactive', 400, 'DESIGNER_INACTIVE');
    }

    if (designerProfile.verificationStatus !== 'APPROVED') {
      throw new AppError('Designer is not KYC verified', 400, 'DESIGNER_NOT_VERIFIED');
    }

    if (!designerProfile.isAvailable) {
      throw new AppError('Designer is currently offline', 400, 'DESIGNER_UNAVAILABLE');
    }

    const cityRegex = new RegExp(`^${escapeRegex(city)}$`, 'i');
    if (!cityRegex.test(designerProfile.city)) {
      throw new AppError(
        `Designer operates in ${designerProfile.city}, not ${city}`,
        400,
        'CITY_MISMATCH'
      );
    }

    const activeRateCards = await RateCard.find({
      city: cityRegex,
      isActive: true,
    }).sort({ createdAt: 1 });

    const consultationCard = activeRateCards.find((rc) =>
      /consult/i.test(rc.category)
    );
    const consultationFeeInr = consultationCard?.essentialRateInr ?? 499;

    const now = new Date();
    const booking = await Booking.create({
      bookingCode: generateBookingCode(),
      customerId: req.user.userId,
      designerId: designerUser._id,
      city: designerProfile.city,
      siteAddress,
      siteLocation: siteLocation ?? DEFAULT_SITE_LOCATION,
      roomsSelected,
      stylePreference,
      indicativeBudget,
      status: 'REQUESTED',
      checkinOtp: generateOtp(),
      consultationFeeInr,
      slaMetrics: {
        requestedAt: now,
        dispatchAttempts: 1,
        etaMinutes: 10,
        slaBreached: false,
      },
    });

    await booking.populate([
      { path: 'customerId', select: 'fullName email phone' },
      { path: 'designerId', select: 'fullName email phone' },
    ]);

    emitBookingEvent('booking:created', {
      booking,
      customerId: extractId(booking.customerId),
      designerId: extractId(booking.designerId),
    });

    res.status(201).json({
      success: true,
      data: {
        booking,
        slaDeadlineAt: new Date(now.getTime() + SLA_RESPONSE_WINDOW_MS).toISOString(),
        cityRateCards: activeRateCards,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyBookings = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const filter =
      req.user.role === 'designer'
        ? { designerId: req.user.userId }
        : { customerId: req.user.userId };

    const bookings = await Booking.find(filter)
      .populate('customerId', 'fullName email phone')
      .populate('designerId', 'fullName email phone')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: { bookings },
    });
  } catch (error) {
    next(error);
  }
};

export const getBookingById = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const booking = await Booking.findById(req.params.id)
      .populate('customerId', 'fullName email phone')
      .populate('designerId', 'fullName email phone');

    if (!booking) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }

    const isAdmin = req.user.role === 'admin';
    const isCustomer = extractId(booking.customerId) === req.user.userId;
    const isDesigner = extractId(booking.designerId) === req.user.userId;

    if (!isAdmin && !isCustomer && !isDesigner) {
      throw new AppError('Access denied to this booking', 403, 'FORBIDDEN');
    }

    res.status(200).json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

export const updateBookingStatus = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const { status: nextStatus } = req.body as { status: BookingStatus };
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      throw new AppError('Booking not found', 404, 'BOOKING_NOT_FOUND');
    }

    const userId = req.user.userId;
    const role = req.user.role;
    const isCustomer = extractId(booking.customerId) === userId;
    const isDesigner = extractId(booking.designerId) === userId;

    if (role === 'customer') {
      if (!isCustomer) {
        throw new AppError('Not authorized for this booking', 403, 'FORBIDDEN');
      }
      if (
        nextStatus !== 'CANCELLED' ||
        !CUSTOMER_CANCELLABLE_STATUSES.includes(booking.status)
      ) {
        throw new AppError(
          `Customer cannot transition booking from ${booking.status} to ${nextStatus}`,
          400,
          'INVALID_STATUS_TRANSITION'
        );
      }
    } else if (role === 'designer') {
      if (!isDesigner) {
        throw new AppError('Not authorized for this booking', 403, 'FORBIDDEN');
      }
      const allowedNext = DESIGNER_TRANSITIONS[booking.status] ?? [];
      if (!allowedNext.includes(nextStatus)) {
        throw new AppError(
          `Designer cannot transition booking from ${booking.status} to ${nextStatus}`,
          400,
          'INVALID_STATUS_TRANSITION'
        );
      }
    } else {
      throw new AppError('Role cannot update consultation status directly', 403, 'FORBIDDEN');
    }

    const now = new Date();
    const requestedAt = booking.slaMetrics?.requestedAt ?? booking.createdAt;
    const exceededSla = now.getTime() - new Date(requestedAt).getTime() > SLA_RESPONSE_WINDOW_MS;

    if (nextStatus === 'ASSIGNED') {
      booking.slaMetrics.assignedAt = now;
      if (exceededSla) booking.slaMetrics.slaBreached = true;
      await DesignerProfile.findOneAndUpdate(
        { userId: booking.designerId },
        { activeBookingId: booking._id }
      );
    } else if (nextStatus === 'ARRIVED' || nextStatus === 'IN_CONSULTATION') {
      if (!booking.slaMetrics.assignedAt) {
        booking.slaMetrics.assignedAt = now;
      }
      if (!booking.slaMetrics.arrivedAt) {
        booking.slaMetrics.arrivedAt = now;
      }
      if (exceededSla) booking.slaMetrics.slaBreached = true;
    } else if (nextStatus === 'COMPLETED') {
      booking.slaMetrics.completedAt = now;
      await DesignerProfile.findOneAndUpdate(
        { userId: booking.designerId, activeBookingId: booking._id },
        { activeBookingId: null }
      );
    } else if (nextStatus === 'CANCELLED') {
      if (role === 'designer' && booking.status === 'REQUESTED') {
        booking.rejectedDesignerIds.push(booking.designerId!);
      }
      if (booking.designerId) {
        await DesignerProfile.findOneAndUpdate(
          { userId: booking.designerId, activeBookingId: booking._id },
          { activeBookingId: null }
        );
      }
    }

    booking.status = nextStatus;
    await booking.save();

    await booking.populate([
      { path: 'customerId', select: 'fullName email phone' },
      { path: 'designerId', select: 'fullName email phone' },
    ]);

    emitBookingEvent('booking:status_updated', {
      booking,
      customerId: extractId(booking.customerId),
      designerId: extractId(booking.designerId),
    });

    res.status(200).json({
      success: true,
      data: { booking },
    });
  } catch (error) {
    next(error);
  }
};

export const adminListBookings = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { status, city, slaBreached } = req.query as {
      status?: BookingStatus;
      city?: string;
      slaBreached?: 'true' | 'false';
    };

    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;
    if (city) filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
    if (slaBreached === 'true') filter['slaMetrics.slaBreached'] = true;
    if (slaBreached === 'false') filter['slaMetrics.slaBreached'] = false;

    const [bookings, total, active, completed, breachedCount] = await Promise.all([
      Booking.find(filter)
        .populate('customerId', 'fullName email phone')
        .populate('designerId', 'fullName email phone')
        .sort({ createdAt: -1 }),
      Booking.countDocuments({}),
      Booking.countDocuments({ status: { $in: ACTIVE_BOOKING_STATUSES } }),
      Booking.countDocuments({ status: 'COMPLETED' }),
      Booking.countDocuments({ 'slaMetrics.slaBreached': true }),
    ]);

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: {
        bookings,
        summary: {
          total,
          active,
          completed,
          slaBreached: breachedCount,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};
