import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const createRateCardSchema = {
  body: z.object({
    city: z.string().trim().min(2, 'City is required').max(80),
    category: z.string().trim().min(2, 'Category is required').max(120),
    description: z.string().trim().min(2, 'Description is required').max(500),
    unit: z.string().trim().min(1, 'Unit is required').max(40),
    essentialRateInr: z.coerce.number().min(0, 'Essential rate must be 0 or more'),
    premiumRateInr: z.coerce.number().min(0, 'Premium rate must be 0 or more'),
    luxuryRateInr: z.coerce.number().min(0, 'Luxury rate must be 0 or more'),
    estimatedDaysPer100Units: z.coerce.number().min(0.1, 'Estimated days must be at least 0.1'),
    isActive: z.boolean().optional().default(true),
  }),
};

export const updateRateCardSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid rate card ID'),
  }),
  body: z
    .object({
      city: z.string().trim().min(2).max(80).optional(),
      category: z.string().trim().min(2).max(120).optional(),
      description: z.string().trim().min(2).max(500).optional(),
      unit: z.string().trim().min(1).max(40).optional(),
      essentialRateInr: z.coerce.number().min(0).optional(),
      premiumRateInr: z.coerce.number().min(0).optional(),
      luxuryRateInr: z.coerce.number().min(0).optional(),
      estimatedDaysPer100Units: z.coerce.number().min(0.1).optional(),
      isActive: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const getRateCardsSchema = {
  query: z.object({
    city: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    includeInactive: z.enum(['true', 'false']).optional(),
  }),
};

