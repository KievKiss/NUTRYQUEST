import { z } from 'zod';

const mealItemSchema = z
  .object({
    foodId: z.string().optional(),
    externalFoodId: z.string().optional(),
    quantity: z.number().positive(),
    unit: z.string().min(1).optional(),
  })
  .refine((value) => value.foodId || value.externalFoodId, {
    message: 'foodId ou externalFoodId deve ser informado.',
  });

export const createMealLogSchema = z.object({
  mealTemplateId: z.string().optional(),
  mealName: z.string().min(2).max(80).optional(),
  loggedAt: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
  items: z.array(mealItemSchema).min(1),
});

export const updateMealLogSchema = z.object({
  mealTemplateId: z.string().optional(),
  mealName: z.string().min(2).max(80).optional(),
  loggedAt: z.string().datetime().optional(),
  notes: z.string().max(500).optional(),
  items: z.array(mealItemSchema).min(1).optional(),
});

export type CreateMealLogInput = z.infer<typeof createMealLogSchema>;
export type UpdateMealLogInput = z.infer<typeof updateMealLogSchema>;
