import { z } from 'zod';

export const completeOnboardingSchema = z.object({
  age: z.number().int().positive().max(120),
  gender: z.enum(['male', 'female', 'other']),
  weightKg: z.number().positive().max(500),
  heightCm: z.number().positive().max(300),
  goal: z.enum(['weight_loss', 'muscle_gain', 'definition', 'recomposition']),
  activityLevel: z.enum(['sedentary', 'light', 'moderate', 'active', 'very_active']),
  restrictions: z.array(z.string().min(1)).max(20).default([]),
  preferences: z.array(z.string().min(1)).max(20).default([]),
  meals: z
    .array(
      z.object({
        name: z.string().min(2).max(80),
        time: z.string().regex(/^\d{2}:\d{2}$/),
      }),
    )
    .min(3)
    .max(6),
});

export type CompleteOnboardingInput = z.infer<typeof completeOnboardingSchema>;
