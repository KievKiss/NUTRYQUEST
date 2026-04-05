import { z } from 'zod';

export const createWeightLogSchema = z.object({
  weightKg: z.number().positive().max(500),
  loggedAt: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
});

export type CreateWeightLogInput = z.infer<typeof createWeightLogSchema>;
