import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const upsertDesignerProfileSchema = {
  body: z.object({
    kycDocumentUrl: z.string().url('Valid KYC document URL is required').trim(),
    portfolioUrls: z.array(z.string().url('Each portfolio item must be a valid URL')).max(20).optional().default([]),
    experienceYears: z.coerce.number().min(0, 'Experience years must be 0 or more').max(70),
    specialties: z.array(z.string().trim().min(1)).max(20).optional().default([]),
    city: z.string().trim().min(2, 'City is required').max(80),
    serviceRadiusKm: z.coerce.number().min(1).max(25).optional().default(5),
    isAvailable: z.boolean().optional(),
    currentLocation: z
      .object({
        type: z.literal('Point').optional().default('Point'),
        coordinates: z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]),
      })
      .optional(),
  }),
};

export const searchDesignersSchema = {
  query: z.object({
    city: z.string().trim().min(1).optional(),
    verified: z.enum(['true', 'false']).optional(),
    available: z.enum(['true', 'false']).optional(),
    specialty: z.string().trim().min(1).optional(),
  }),
};

export const adminListDesignersSchema = {
  query: z.object({
    status: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional(),
    city: z.string().trim().min(1).optional(),
  }),
};

export const adminUpdateDesignerStatusSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid designer profile ID'),
  }),
  body: z
    .object({
      verificationStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional(),
      isVerified: z.boolean().optional(),
      isActive: z.boolean().optional(),
    })
    .refine(
      (data) =>
        data.verificationStatus !== undefined ||
        data.isVerified !== undefined ||
        data.isActive !== undefined,
      {
        message: 'Provide at least one of verificationStatus, isVerified, or isActive',
      }
    ),
};

