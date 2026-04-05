import { z } from 'zod';

export const searchFoodsQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(''),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().max(50).optional().default(20),
});

export const searchFoodsLegacyQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().max(50).optional().default(20),
});

export const foodNutritionQuerySchema = z.object({
  grams: z.coerce.number().positive().max(5000).optional().default(100),
});

const nutrientInputSchema = z.object({
  code: z.string().trim().max(80).optional(),
  name: z.string().trim().min(2).max(120),
  unit: z.string().trim().min(1).max(20),
  value: z.number().nonnegative(),
});

const portionInputSchema = z.object({
  description: z.string().trim().min(1).max(80),
  gramWeight: z.number().positive(),
});

export const createFoodSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().min(2).max(400).optional(),
  brand: z.string().trim().min(1).max(120).optional(),
  servingSize: z.number().positive().max(5000).optional().default(100),
  servingUnit: z.string().trim().min(1).max(20).optional().default('g'),
  aliases: z.array(z.string().trim().min(1).max(120)).max(20).optional().default([]),
  portions: z.array(portionInputSchema).max(20).optional().default([]),
  macros: z.object({
    calories: z.number().nonnegative(),
    protein: z.number().nonnegative(),
    carbs: z.number().nonnegative(),
    fat: z.number().nonnegative(),
  }),
  micronutrients: z.array(nutrientInputSchema).max(80).optional().default([]),
});

const userFoodBaseSchema = z.object({
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().min(1).max(120).optional(),
  barcode: z.string().trim().min(6).max(40).optional(),
  servingDescription: z.string().trim().min(1).max(120),
  servingGrams: z.number().positive().max(5000),
  calories: z.number().nonnegative(),
  protein: z.number().nonnegative(),
  carbs: z.number().nonnegative(),
  fat: z.number().nonnegative(),
  fiber: z.number().nonnegative().optional(),
  sodium: z.number().nonnegative().optional(),
  sugar: z.number().nonnegative().optional(),
  notes: z.string().trim().max(500).optional(),
  aliases: z.array(z.string().trim().min(1).max(120)).max(20).optional().default([]),
});

export const listUserFoodsQuerySchema = z.object({
  search: z.string().trim().max(120).optional().default(''),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().positive().max(50).optional().default(20),
});

export const createUserFoodSchema = userFoodBaseSchema;

export const updateUserFoodSchema = userFoodBaseSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: 'Informe ao menos um campo para atualizar.',
  },
);

export type SearchFoodsQuery = z.infer<typeof searchFoodsQuerySchema>;
export type SearchFoodsLegacyQuery = z.infer<typeof searchFoodsLegacyQuerySchema>;
export type FoodNutritionQuery = z.infer<typeof foodNutritionQuerySchema>;
export type CreateFoodInput = z.infer<typeof createFoodSchema>;
export type ListUserFoodsQuery = z.infer<typeof listUserFoodsQuerySchema>;
export type CreateUserFoodInput = z.infer<typeof createUserFoodSchema>;
export type UpdateUserFoodInput = z.infer<typeof updateUserFoodSchema>;
