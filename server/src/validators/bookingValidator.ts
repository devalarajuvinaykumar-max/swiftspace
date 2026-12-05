import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createBookingSchema = {
  body: z.object({
    designerId: z.string().regex(objectIdRegex, 'Valid designer ID is required'),
    city: z.string().trim().min(2, 'City is required').max(80),
    siteAddress: z.string().trim().min(5, 'Site address is required').max(300),
    roomsSelected: z
      .array(z.string().trim().min(1))
      .min(1, 'Select at least one room')
      .max(20),
    stylePreference: z.string().trim().min(2, 'Style preference is required').max(120),
    indicativeBudget: z.coerce.number().min(0).optional(),
    siteLocation: z
      .object({
        type: z.literal('Point').optional().default('Point'),
        coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
      })
      .optional(),
  }),
};

export const bookingIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid booking ID'),
  }),
};

export const updateBookingStatusSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid booking ID'),
  }),
  body: z.object({
    status: z.enum([
      'ASSIGNED',
      'EN_ROUTE',
      'ARRIVED',
      'IN_CONSULTATION',
      'COMPLETED',
      'CANCELLED',
    ]),
  }),
};

export const adminListBookingsSchema = {
  query: z.object({
    status: z
      .enum([
        'REQUESTED',
        'DISPATCHING',
        'ASSIGNED',
        'EN_ROUTE',
        'ARRIVED',
        'IN_CONSULTATION',
        'QUOTED',
        'APPROVED_FOR_EXECUTION',
        'COMPLETED',
        'CANCELLED',
        'NO_DESIGNER_AVAILABLE',
      ])
      .optional(),
    city: z.string().trim().min(1).optional(),
    slaBreached: z.enum(['true', 'false']).optional(),
  }),
};

