import { Injectable } from '@nestjs/common';
import { OpenFoodFactsService } from './open-food-facts.service';
import { UserFoodsService } from './user-foods.service';

@Injectable()
export class FoodsService {
  constructor(
    private readonly openFoodFactsService: OpenFoodFactsService,
    private readonly userFoodsService: UserFoodsService,
  ) {}

  async searchFoods(_userId: string, query: string, page = 1, pageSize = 20) {
    return this.openFoodFactsService.searchFoods(query, page, pageSize);
  }

  async getFoodByExternalId(identifier: string, userId?: string) {
    if (userId) {
      const userFood = await this.userFoodsService.findById(userId, identifier);

      if (userFood) {
        return this.userFoodsService.getById(userId, identifier);
      }
    }

    return this.openFoodFactsService.getFoodByBarcode(identifier);
  }

  async getFoodDetails(userId: string, identifier: string) {
    const userFood = await this.userFoodsService.findById(userId, identifier);

    if (userFood) {
      return this.userFoodsService.getById(userId, identifier);
    }

    return this.openFoodFactsService.getFoodByBarcode(identifier);
  }

  async getFoodNutrition(userId: string, identifier: string, grams = 100) {
    const userFood = await this.userFoodsService.findById(userId, identifier);

    if (userFood) {
      return this.userFoodsService.getNutrition(userId, identifier, grams);
    }

    return this.openFoodFactsService.getNutrition(identifier, grams);
  }

  async lookupFoodByBarcode(_userId: string, barcode: string) {
    return this.openFoodFactsService.getFoodByBarcode(barcode);
  }

  async resolveFoodForMeal(
    userId: string,
    input: {
      foodId?: string;
      externalFoodId?: string;
    },
  ) {
    if (input.foodId) {
      const userFood = await this.userFoodsService.findById(userId, input.foodId);

      if (userFood) {
        return this.userFoodsService.serializeMealFood(userFood);
      }
    }

    const barcode = input.externalFoodId ?? input.foodId;

    if (!barcode) {
      return null;
    }

    const food = await this.openFoodFactsService.getFoodByBarcode(barcode);

    return {
      kind: 'external' as const,
      id: food.id,
      externalId: food.externalId,
      userFoodId: null,
      name: food.name,
      brand: food.brand,
      servingSize: food.servingSize,
      servingUnit: food.servingUnit,
      calories: food.macros.calories,
      proteinGrams: food.macros.protein,
      carbsGrams: food.macros.carbs,
      fatGrams: food.macros.fats,
    };
  }
}
/*
import { randomUUID } from 'crypto';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { FoodRecord, FoodRepository } from './food.repository';
import { CatalogFoodDefinition, FOOD_CATALOG, buildCatalogFoodPersistence } from './food-catalog';
import { CreateFoodInput } from './dto/food.schemas';
import {
  MACRO_NUTRIENT_CODES,
  buildNutrientCode,
  buildSearchAliases,
  localizeFoodName,
  localizeServingUnit,
  normalizeSearchValue,
  resolveNutrientDefinition,
  scaleNutrientValue,
} from './food.utils';

@Injectable()
export class FoodsService {
  private readonly logger = new Logger(FoodsService.name);
  private catalogSyncPromise: Promise<void> | null = null;

  constructor(
    private readonly foodRepository: FoodRepository,
    private readonly prisma: PrismaService,
  ) {}

  async searchFoods(query: string, page = 1, pageSize = 20) {
    await this.ensureCatalogLoaded();

    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
    const safePageSize =
      Number.isFinite(pageSize) && pageSize > 0 ? Math.min(Math.floor(pageSize), 50) : 20;
    const rawSearch = query.trim();
    const normalizedSearch = normalizeSearchValue(rawSearch);

    const result = normalizedSearch
      ? await this.foodRepository.searchFoods({
          normalizedSearch,
          rawSearch,
          page: safePage,
          pageSize: safePageSize,
        })
      : await this.foodRepository.listFoods(safePage, safePageSize);

    const rankedItems = normalizedSearch ? this.rankFoods(result.items, normalizedSearch).slice(0, safePageSize) : result.items;

    return {
      items: rankedItems.map((food) => this.serializeFoodSummary(food)),
      total: result.total,
      page: safePage,
      pageSize: safePageSize,
      source: 'database',
    };
  }

  async getFoodByExternalId(identifier: string) {
    await this.ensureCatalogLoaded();
    const food = await this.foodRepository.findByIdentifier(identifier);

    if (!food) {
      throw new NotFoundException({
        code: 'FOOD_NOT_FOUND',
        message: 'Alimento nao encontrado.',
      });
    }

    return this.serializeFoodSummary(food);
  }

  async getFoodDetails(identifier: string) {
    await this.ensureCatalogLoaded();
    const food = await this.foodRepository.findByIdentifier(identifier);

    if (!food) {
      throw new NotFoundException({
        code: 'FOOD_NOT_FOUND',
        message: 'Alimento nao encontrado.',
      });
    }

    return {
      ...this.serializeFoodSummary(food),
      description: food.description,
      aliases: food.aliases.map((alias) => alias.alias),
      defaultPortion: {
        description: `${food.servingSize}${localizeServingUnit(food.servingUnit)}`,
        gramWeight: food.servingSize,
        unit: localizeServingUnit(food.servingUnit),
      },
      portions: food.portions.map((portion) => ({
        id: portion.id,
        description: portion.description,
        gramWeight: portion.gramWeight,
      })),
      nutrientsPer100g: {
        kcal: food.calories,
        protein: food.proteinGrams,
        carbs: food.carbsGrams,
        fat: food.fatGrams,
        micronutrients: this.serializeMicronutrients(food, 100),
      },
      createdAt: food.createdAt.toISOString(),
      updatedAt: food.updatedAt.toISOString(),
    };
  }

  async getFoodNutrition(identifier: string, grams = 100) {
    await this.ensureCatalogLoaded();
    const food = await this.foodRepository.findByIdentifier(identifier);

    if (!food) {
      throw new NotFoundException({
        code: 'FOOD_NOT_FOUND',
        message: 'Alimento nao encontrado.',
      });
    }

    const safeGrams = Math.round(Math.max(grams, 0.1) * 100) / 100;

    return {
      food: {
        id: food.id,
        externalId: food.externalId,
        name: localizeFoodName(food.name),
        description: food.description,
        source: food.source.toLowerCase(),
      },
      grams: safeGrams,
      per100g: {
        kcal: food.calories,
        protein: food.proteinGrams,
        carbs: food.carbsGrams,
        fat: food.fatGrams,
        micronutrients: this.serializeMicronutrients(food, 100),
      },
      proportional: {
        kcal: scaleNutrientValue(food.calories, safeGrams),
        protein: scaleNutrientValue(food.proteinGrams, safeGrams),
        carbs: scaleNutrientValue(food.carbsGrams, safeGrams),
        fat: scaleNutrientValue(food.fatGrams, safeGrams),
        micronutrients: this.serializeMicronutrients(food, safeGrams),
      },
      portions: food.portions.map((portion) => ({
        id: portion.id,
        description: portion.description,
        gramWeight: portion.gramWeight,
      })),
    };
  }

  async createFood(input: CreateFoodInput) {
    await this.ensureCatalogLoaded();

    const aliases = buildSearchAliases(input.name, input.aliases);
    const externalId = `manual-${randomUUID()}`;
    const nutrients = [
      {
        code: MACRO_NUTRIENT_CODES.energy,
        name: 'Energy',
        unit: 'kcal',
        value: input.macros.calories,
      },
      {
        code: MACRO_NUTRIENT_CODES.protein,
        name: 'Protein',
        unit: 'g',
        value: input.macros.protein,
      },
      {
        code: MACRO_NUTRIENT_CODES.carbs,
        name: 'Carbohydrate',
        unit: 'g',
        value: input.macros.carbs,
      },
      {
        code: MACRO_NUTRIENT_CODES.fat,
        name: 'Total Fat',
        unit: 'g',
        value: input.macros.fat,
      },
      ...input.micronutrients,
    ].map((nutrient, index) => {
      const resolved = resolveNutrientDefinition({
        code: nutrient.code,
        name: nutrient.name,
        unit: nutrient.unit,
      });

      return {
        code: resolved.code,
        name: resolved.name,
        unit: resolved.unit,
        sortOrder: resolved.sortOrder + index,
        value: nutrient.value,
      };
    });

    const nutrientDefinitions = await Promise.all(
      nutrients.map((nutrient) =>
        this.prisma.nutrient.upsert({
          where: { code: nutrient.code },
          update: {
            name: nutrient.name,
            unit: nutrient.unit,
            sortOrder: nutrient.sortOrder,
          },
          create: {
            code: nutrient.code,
            name: nutrient.name,
            unit: nutrient.unit,
            sortOrder: nutrient.sortOrder,
          },
        }),
      ),
    );

    const nutrientIdByCode = new Map(nutrientDefinitions.map((nutrient) => [nutrient.code, nutrient.id]));

    const food = await this.foodRepository.createFood({
      externalId,
      source: 'CUSTOM',
      name: input.name,
      normalizedName: normalizeSearchValue(input.name),
      description: input.description ?? null,
      brand: input.brand ?? null,
      servingSize: input.servingSize,
      servingUnit: input.servingUnit,
      calories: input.macros.calories,
      proteinGrams: input.macros.protein,
      carbsGrams: input.macros.carbs,
      fatGrams: input.macros.fat,
      metadata: {
        sourceLabel: 'manual_entry',
      },
      aliases: {
        create: aliases.map((alias) => ({
          alias,
          normalizedAlias: normalizeSearchValue(alias),
        })),
      },
      portions: {
        create:
          input.portions.length > 0
            ? input.portions
            : [{ description: `${input.servingSize}${input.servingUnit}`, gramWeight: input.servingSize }],
      },
      nutrients: {
        create: nutrients.map((nutrient) => ({
          nutrientId: nutrientIdByCode.get(nutrient.code) ?? '',
          value: nutrient.value,
        })),
      },
    });

    this.logger.log(`Manual food created: ${food.id} (${food.name})`);

    return this.getFoodDetails(food.id);
  }

  private async ensureCatalogLoaded() {
    if (!this.catalogSyncPromise) {
      this.catalogSyncPromise = (async () => {
        await this.prisma.foodReference.deleteMany({
          where: {
            externalId: {
              startsWith: 'seed-',
            },
          },
        });

        for (const food of FOOD_CATALOG) {
          await this.upsertCatalogFood(food);
        }
      })().catch((error) => {
        this.catalogSyncPromise = null;
        throw error;
      });
    }

    await this.catalogSyncPromise;
  }

  private async upsertCatalogFood(food: CatalogFoodDefinition) {
    const basePayload = buildCatalogFoodPersistence(food);
    const nutrientDefinitions = await Promise.all(
      food.nutrients.map((nutrient) =>
        this.prisma.nutrient.upsert({
          where: { code: nutrient.code },
          update: {
            name: nutrient.name,
            unit: nutrient.unit,
            sortOrder: nutrient.sortOrder,
          },
          create: {
            code: nutrient.code,
            name: nutrient.name,
            unit: nutrient.unit,
            sortOrder: nutrient.sortOrder,
          },
        }),
      ),
    );

    const nutrientIdByCode = new Map(nutrientDefinitions.map((nutrient) => [nutrient.code, nutrient.id]));

    await this.prisma.foodReference.upsert({
      where: { externalId: food.externalId },
      update: {
        ...basePayload,
        aliases: {
          deleteMany: {},
          create: food.aliases.map((alias) => ({
            alias,
            normalizedAlias: normalizeSearchValue(alias),
          })),
        },
        portions: {
          deleteMany: {},
          create: food.portions,
        },
        nutrients: {
          deleteMany: {},
          create: food.nutrients.map((nutrient) => ({
            nutrientId: nutrientIdByCode.get(nutrient.code) ?? '',
            value: nutrient.value,
          })),
        },
      },
      create: {
        ...basePayload,
        aliases: {
          create: food.aliases.map((alias) => ({
            alias,
            normalizedAlias: normalizeSearchValue(alias),
          })),
        },
        portions: {
          create: food.portions,
        },
        nutrients: {
          create: food.nutrients.map((nutrient) => ({
            nutrientId: nutrientIdByCode.get(nutrient.code) ?? '',
            value: nutrient.value,
          })),
        },
      },
    });
  }

  private rankFoods(foods: FoodRecord[], normalizedSearch: string) {
    return foods
      .map((food) => ({
        food,
        score: this.scoreFood(food, normalizedSearch),
      }))
      .sort((left, right) => {
        if (right.score !== left.score) {
          return right.score - left.score;
        }

        return left.food.name.localeCompare(right.food.name, 'pt-BR');
      })
      .map((entry) => entry.food);
  }

  private scoreFood(food: FoodRecord, normalizedSearch: string) {
    const terms = [
      food.normalizedName,
      ...food.aliases.map((alias) => alias.normalizedAlias),
      ...(food.description ? [normalizeSearchValue(food.description)] : []),
    ].filter(Boolean);

    let score = 0;

    for (const term of terms) {
      if (term === normalizedSearch) {
        score = Math.max(score, 120);
        continue;
      }

      if (term.startsWith(normalizedSearch)) {
        score = Math.max(score, 100);
        continue;
      }

      if (term.includes(` ${normalizedSearch}`)) {
        score = Math.max(score, 90);
        continue;
      }

      if (term.includes(normalizedSearch)) {
        score = Math.max(score, 80);
      }
    }

    return score;
  }

  private serializeFoodSummary(food: FoodRecord) {
    return {
      id: food.id,
      externalId: food.externalId,
      source: food.source.toLowerCase(),
      name: localizeFoodName(food.name),
      description: food.description,
      brand: food.brand,
      aliases: food.aliases.map((alias) => alias.alias),
      servingSize: food.servingSize,
      servingUnit: localizeServingUnit(food.servingUnit),
      portions: food.portions.map((portion) => ({
        id: portion.id,
        description: portion.description,
        gramWeight: portion.gramWeight,
      })),
      macros: {
        protein: food.proteinGrams,
        carbs: food.carbsGrams,
        fats: food.fatGrams,
        calories: food.calories,
      },
    };
  }

  private serializeMicronutrients(food: FoodRecord, grams: number) {
    return food.nutrients
      .filter((entry) => !Object.values(MACRO_NUTRIENT_CODES).includes(entry.nutrient.code as (typeof MACRO_NUTRIENT_CODES)[keyof typeof MACRO_NUTRIENT_CODES]))
      .map((entry) => ({
        code: entry.nutrient.code,
        name: entry.nutrient.name,
        unit: entry.nutrient.unit,
        value: scaleNutrientValue(entry.value, grams),
      }));
  }
}
*/
