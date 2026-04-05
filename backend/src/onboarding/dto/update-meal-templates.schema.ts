import { z } from 'zod';

export const updateMealTemplatesSchema = z.object({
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

export type UpdateMealTemplatesInput = z.infer<typeof updateMealTemplatesSchema>;
