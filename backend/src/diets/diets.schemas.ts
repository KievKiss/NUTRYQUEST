import { z } from 'zod';

export const selectDietSchema = z.object({
  dietPlanId: z.string().min(1),
});

export type SelectDietInput = z.infer<typeof selectDietSchema>;
