import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, 'Full name is required').max(120),
    email: z.string().email('Valid email is required'),
    phone: z.string().min(7, 'Valid phone number is required').max(20),
    password: z.string().min(8, 'Password must be at least 8 characters').max(128),
    role: z.enum(['customer', 'designer', 'admin']).optional().default('customer'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Valid email is required'),
    password: z.string().min(1, 'Password is required'),
  }),
});