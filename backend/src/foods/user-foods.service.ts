import { Injectable, NotFoundException } from '@nestjs/common';
import { FoodRepository, UserFoodRecord } from './food.repository';
import {
  CreateUserFoodInput,
  UpdateUserFoodInput,
} from './dto/food.schemas';
import {
  buildSearchAliases,
  normalizeBarcode,
  normalizeSearchValue,
  scaleNutrientValue,
} from './food.utils';

@Injectable()
export class UserFoodsService {
  constructor(private readonly foodRepository: FoodRepository) {}

  async list(userId: string, search = '', page = 1, pageSize = 20) {
    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
    const safePageSize =
      Number.isFinite(pageSize) && pageSize > 0 ? Math.min(Math.floor(pageSize), 50) : 20;
    const rawSearch = search.trim();
    const normalizedSearch = normalizeSearchValue(rawSearch);

    const result = normalizedSearch
      ? await this.foodRepository.searchUserFoods({
          userId,
          normalizedSearch,
          rawSearch,
          page: safePage,
          pageSize: safePageSize,
        })
      : await this.foodRepository.listUserFoods(userId, safePage, safePageSize);

    return {
      items: result.items.map((food) => this.serializeSummary(food)),
      total: result.total,
      page: safePage,
      pageSize: safePageSize,
    };
  }

  async getById(userId: string, id: string) {
    const food = await this.findById(userId, id);

    if (!food) {
      throw new NotFoundException({
        code: 'USER_FOOD_NOT_FOUND',
        message: 'Alimento personalizado nao encontrado.',
      });
    }

    return this.serializeDetails(food);
  }

  async create(userId: string, input: CreateUserFoodInput) {
    const aliases = buildSearchAliases(input.name, input.aliases);
    const barcode = input.barcode ? normalizeBarcode(input.barcode) : null;

    const food = await this.foodRepository.createUserFood({
      user: {
        connect: {
          id: userId,
        },
      },
      name: input.name,
      normalizedName: normalizeSearchValue(input.name),
      brand: input.brand ?? null,
      normalizedBrand: input.brand ? normalizeSearchValue(input.brand) : null,
      barcode,
      servingDescription: input.servingDescription,
      servingGrams: input.servingGrams,
      calories: input.calories,
      proteinGrams: input.protein,
      carbsGrams: input.carbs,
      fatGrams: input.fat,
      fiberGrams: input.fiber ?? null,
      sodiumMg: input.sodium ?? null,
      sugarGrams: input.sugar ?? null,
      notes: input.notes ?? null,
      metadata: {
        sourceLabel: 'user_food',
      },
      aliases: {
        create: aliases.map((alias) => ({
          alias,
          normalizedAlias: normalizeSearchValue(alias),
        })),
      },
    });

    return this.serializeDetails(food);
  }

  async update(userId: string, id: string, input: UpdateUserFoodInput) {
    const existing = await this.findById(userId, id);

    if (!existing) {
      throw new NotFoundException({
        code: 'USER_FOOD_NOT_FOUND',
        message: 'Alimento personalizado nao encontrado.',
      });
    }

    const nextName = input.name ?? existing.name;
    const nextBrand = input.brand !== undefined ? input.brand : existing.brand;
    const nextAliases =
      input.aliases !== undefined
        ? buildSearchAliases(nextName, input.aliases)
        : existing.aliases.map((alias) => alias.alias);

    const food = await this.foodRepository.updateUserFood(id, userId, {
      name: input.name,
      normalizedName: input.name ? normalizeSearchValue(input.name) : undefined,
      brand: input.brand,
      normalizedBrand:
        nextBrand !== undefined
          ? nextBrand
            ? normalizeSearchValue(nextBrand)
            : null
          : undefined,
      barcode:
        input.barcode !== undefined ? (input.barcode ? normalizeBarcode(input.barcode) : null) : undefined,
      servingDescription: input.servingDescription,
      servingGrams: input.servingGrams,
      calories: input.calories,
      proteinGrams: input.protein,
      carbsGrams: input.carbs,
      fatGrams: input.fat,
      fiberGrams: input.fiber,
      sodiumMg: input.sodium,
      sugarGrams: input.sugar,
      notes: input.notes,
      aliases:
        input.aliases !== undefined || input.name !== undefined
          ? {
              deleteMany: {},
              create: nextAliases.map((alias) => ({
                alias,
                normalizedAlias: normalizeSearchValue(alias),
              })),
            }
          : undefined,
    });

    return this.serializeDetails(food);
  }

  async remove(userId: string, id: string) {
    const existing = await this.findById(userId, id);

    if (!existing) {
      throw new NotFoundException({
        code: 'USER_FOOD_NOT_FOUND',
        message: 'Alimento personalizado nao encontrado.',
      });
    }

    await this.foodRepository.deleteUserFood(id, userId);

    return {
      deleted: true,
      id,
    };
  }

  async getNutrition(userId: string, id: string, grams = 100) {
    const food = await this.findById(userId, id);

    if (!food) {
      throw new NotFoundException({
        code: 'USER_FOOD_NOT_FOUND',
        message: 'Alimento personalizado nao encontrado.',
      });
    }

    const safeGrams = Math.round(Math.max(grams, 0.1) * 100) / 100;
    const per100g = this.getPer100gMacros(food);
    const micronutrients = this.getMicronutrientsPer100g(food);

    return {
      food: {
        id: food.id,
        externalId: null,
        name: food.name,
        description: food.notes ?? null,
        source: 'user',
        image: null,
      },
      grams: safeGrams,
      per100g: {
        kcal: per100g.calories,
        protein: per100g.protein,
        carbs: per100g.carbs,
        fat: per100g.fat,
        micronutrients,
      },
      proportional: {
        kcal: scaleNutrientValue(per100g.calories, safeGrams),
        protein: scaleNutrientValue(per100g.protein, safeGrams),
        carbs: scaleNutrientValue(per100g.carbs, safeGrams),
        fat: scaleNutrientValue(per100g.fat, safeGrams),
        micronutrients: micronutrients.map((nutrient) => ({
          ...nutrient,
          value: scaleNutrientValue(nutrient.value, safeGrams),
        })),
      },
      portions: [
        {
          id: `user-portion-${food.id}`,
          description: food.servingDescription,
          gramWeight: food.servingGrams,
        },
      ],
    };
  }

  async findById(userId: string, id: string) {
    return this.foodRepository.findUserFoodById(userId, id);
  }

  serializeMealFood(food: UserFoodRecord) {
    const per100g = this.getPer100gMacros(food);

    return {
      kind: 'user' as const,
      id: food.id,
      externalId: null,
      userFoodId: food.id,
      name: food.name,
      brand: food.brand ?? null,
      servingSize: food.servingGrams,
      servingUnit: 'g',
      calories: per100g.calories,
      proteinGrams: per100g.protein,
      carbsGrams: per100g.carbs,
      fatGrams: per100g.fat,
    };
  }

  private serializeSummary(food: UserFoodRecord) {
    const per100g = this.getPer100gMacros(food);

    return {
      id: food.id,
      externalId: null,
      source: 'user',
      rawSource: 'user',
      name: food.name,
      description: food.notes ?? null,
      brand: food.brand ?? null,
      image: null,
      barcode: food.barcode,
      aliases: food.aliases.map((alias) => alias.alias),
      servingSize: food.servingGrams,
      servingUnit: 'g',
      portions: [
        {
          id: `user-portion-${food.id}`,
          description: food.servingDescription,
          gramWeight: food.servingGrams,
        },
      ],
      macros: {
        calories: per100g.calories,
        protein: per100g.protein,
        carbs: per100g.carbs,
        fats: per100g.fat,
      },
    };
  }

  private serializeDetails(food: UserFoodRecord) {
    const summary = this.serializeSummary(food);

    return {
      ...summary,
      defaultPortion: {
        description: food.servingDescription,
        gramWeight: food.servingGrams,
        unit: 'g',
      },
      nutrientsPer100g: {
        kcal: summary.macros.calories,
        protein: summary.macros.protein,
        carbs: summary.macros.carbs,
        fat: summary.macros.fats,
        micronutrients: this.getMicronutrientsPer100g(food),
      },
      createdAt: food.createdAt.toISOString(),
      updatedAt: food.updatedAt.toISOString(),
    };
  }

  private getPer100gMacros(food: UserFoodRecord) {
    return {
      calories: this.scaleServingTo100g(food.calories, food.servingGrams),
      protein: this.scaleServingTo100g(food.proteinGrams, food.servingGrams),
      carbs: this.scaleServingTo100g(food.carbsGrams, food.servingGrams),
      fat: this.scaleServingTo100g(food.fatGrams, food.servingGrams),
    };
  }

  private getMicronutrientsPer100g(food: UserFoodRecord) {
    return [
      food.fiberGrams !== null && food.fiberGrams !== undefined
        ? {
            code: 'FIBER',
            name: 'Fiber',
            unit: 'g',
            value: this.scaleServingTo100g(food.fiberGrams, food.servingGrams),
          }
        : null,
      food.sodiumMg !== null && food.sodiumMg !== undefined
        ? {
            code: 'SODIUM',
            name: 'Sodium',
            unit: 'mg',
            value: this.scaleServingTo100g(food.sodiumMg, food.servingGrams),
          }
        : null,
      food.sugarGrams !== null && food.sugarGrams !== undefined
        ? {
            code: 'SUGAR',
            name: 'Sugars',
            unit: 'g',
            value: this.scaleServingTo100g(food.sugarGrams, food.servingGrams),
          }
        : null,
    ].filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));
  }

  private scaleServingTo100g(value: number, servingGrams: number) {
    if (!Number.isFinite(servingGrams) || servingGrams <= 0) {
      return 0;
    }

    return Math.round(((value * 100) / servingGrams) * 100) / 100;
  }
}
