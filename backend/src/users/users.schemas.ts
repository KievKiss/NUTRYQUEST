import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  nickname: z.union([z.string().trim().min(3).max(30), z.literal('')]).optional(),
  email: z.string().email().optional(),
  avatarUrl: z.union([z.string().url(), z.literal('')]).optional(),
  age: z.number().int().positive().max(120).optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
  weightKg: z.number().positive().max(500).optional(),
  heightCm: z.number().positive().max(300).optional(),
  activityLevel: z
    .enum(['sedentary', 'light', 'moderate', 'active', 'very_active'])
    .optional(),
  goal: z.enum(['weight_loss', 'muscle_gain', 'definition', 'recomposition']).optional(),
  preferences: z.array(z.string().min(1)).max(20).optional(),
  restrictions: z.array(z.string().min(1)).max(20).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
