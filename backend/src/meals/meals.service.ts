import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { formatDateOnly, toDateOnly } from '../common/utils/date.utils';
import { FoodsService } from '../foods/foods.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProgressService } from '../progress/progress.service';
import { CreateMealLogInput, UpdateMealLogInput } from './dto/meal-log.schemas';

@Injectable()
export class MealsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly foodsService: FoodsService,
    private readonly progressService: ProgressService,
  ) {}

  async listToday(userId: string, rawDate?: string) {
    const date = rawDate ? toDateOnly(rawDate) : toDateOnly(new Date());
    const nextDate = new Date(date);
    nextDate.setUTCDate(nextDate.getUTCDate() + 1);

    const [templates, logs] = await Promise.all([
      this.prisma.mealTemplate.findMany({
        where: { userId, isActive: true },
        orderBy: { position: 'asc' },
      }),
      this.prisma.mealLog.findMany({
        where: {
          userId,
          loggedAt: {
            gte: date,
            lt: nextDate,
          },
        },
        include: { items: true },
        orderBy: { loggedAt: 'asc' },
      }),
    ]);

    return templates.map((template) => {
      const templateLogs = logs.filter((log) => log.mealTemplateId === template.id);
      const items = templateLogs.flatMap((log) => log.items);
      const primaryLog = templateLogs[templateLogs.length - 1] ?? null;

      return {
        id: template.id,
        mealLogId: primaryLog?.id ?? null,
        name: template.name,
        scheduledTime: template.scheduledTime,
        isFavorite: false,
        foods: items.map((item) => ({
          id: item.id,
          mealLogId: item.mealLogId,
          foodId: item.userFoodId,
          externalFoodId: item.externalFoodId,
          name: item.foodNameSnapshot,
          quantity: item.quantity,
          unit: item.unit,
          macros: {
            protein: item.proteinGrams,
            carbs: item.carbsGrams,
            fats: item.fatGrams,
            calories: item.calories,
          },
        })),
      };
    });
  }

  async listFavorites(userId: string) {
    const favorites = await this.prisma.favoriteMeal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return favorites.map((favorite) => ({
      id: favorite.id,
      name: favorite.name,
      notes: favorite.notes,
      items: favorite.items,
      totalCalories: favorite.totalCalories,
      totalProteinGrams: favorite.totalProteinGrams,
      totalCarbsGrams: favorite.totalCarbsGrams,
      totalFatGrams: favorite.totalFatGrams,
    }));
  }

  async createLog(userId: string, input: CreateMealLogInput) {
    const mealTemplate = input.mealTemplateId
      ? await this.prisma.mealTemplate.findFirst({
          where: { id: input.mealTemplateId, userId },
        })
      : null;

    if (input.mealTemplateId && !mealTemplate) {
      throw new NotFoundException({
        code: 'MEAL_TEMPLATE_NOT_FOUND',
        message: 'Template de refeicao nao encontrado.',
      });
    }

    const items = await Promise.all(input.items.map((item) => this.resolveFoodItem(userId, item)));
    const totals = this.calculateTotals(items);
    const loggedAt = input.loggedAt ? new Date(input.loggedAt) : new Date();

    const mealLog = await this.prisma.mealLog.create({
      data: {
        userId,
        mealTemplateId: mealTemplate?.id ?? null,
        loggedAt,
        mealNameSnapshot: input.mealName ?? mealTemplate?.name ?? 'Refeicao',
        scheduledTimeSnapshot: mealTemplate?.scheduledTime ?? null,
        notes: input.notes,
        totalCalories: totals.calories,
        totalProteinGrams: totals.protein,
        totalCarbsGrams: totals.carbs,
        totalFatGrams: totals.fats,
        items: {
          create: items.map((item) => ({
            userFoodId: item.food.userFoodId,
            externalFoodId: item.food.externalId,
            foodNameSnapshot: item.food.name,
            brandSnapshot: item.food.brand,
            quantity: item.quantity,
            unit: item.unit,
            servingSize: item.food.servingSize,
            calories: item.macros.calories,
            proteinGrams: item.macros.protein,
            carbsGrams: item.macros.carbs,
            fatGrams: item.macros.fats,
          })),
        },
      },
      include: { items: true },
    });

    await this.progressService.recalculateForDate(userId, toDateOnly(loggedAt));

    return this.serializeMealLog(mealLog);
  }

  async updateLog(userId: string, mealLogId: string, input: UpdateMealLogInput) {
    const existing = await this.prisma.mealLog.findFirst({
      where: { id: mealLogId, userId },
      include: { items: true },
    });

    if (!existing) {
      throw new NotFoundException({
        code: 'MEAL_LOG_NOT_FOUND',
        message: 'Registro de refeicao nao encontrado.',
      });
    }

    const newMealTemplate = input.mealTemplateId
      ? await this.prisma.mealTemplate.findFirst({
          where: { id: input.mealTemplateId, userId },
        })
      : existing.mealTemplateId
        ? await this.prisma.mealTemplate.findFirst({
            where: { id: existing.mealTemplateId, userId },
          })
        : null;

    const resolvedItems = input.items
      ? await Promise.all(input.items.map((item) => this.resolveFoodItem(userId, item)))
      : existing.items.map((item) => ({
          food: {
            userFoodId: item.userFoodId ?? null,
            externalId: item.externalFoodId ?? null,
            name: item.foodNameSnapshot,
            brand: item.brandSnapshot,
            servingSize: item.servingSize,
            servingUnit: item.unit,
            calories: item.calories,
            proteinGrams: item.proteinGrams,
            carbsGrams: item.carbsGrams,
            fatGrams: item.fatGrams,
          },
          quantity: item.quantity,
          unit: item.unit,
          macros: {
            calories: item.calories,
            protein: item.proteinGrams,
            carbs: item.carbsGrams,
            fats: item.fatGrams,
          },
        }));

    const totals = this.calculateTotals(resolvedItems);
    const oldDate = toDateOnly(existing.loggedAt);
    const newLoggedAt = input.loggedAt ? new Date(input.loggedAt) : existing.loggedAt;

    const updated = await this.prisma.$transaction(async (transaction) => {
      if (input.items) {
        await transaction.mealItem.deleteMany({
          where: { mealLogId },
        });
      }

      return transaction.mealLog.update({
        where: { id: mealLogId },
        data: {
          mealTemplateId: newMealTemplate?.id ?? null,
          mealNameSnapshot: input.mealName ?? newMealTemplate?.name ?? existing.mealNameSnapshot,
          scheduledTimeSnapshot: newMealTemplate?.scheduledTime ?? existing.scheduledTimeSnapshot,
          loggedAt: newLoggedAt,
          notes: input.notes ?? existing.notes,
          totalCalories: totals.calories,
          totalProteinGrams: totals.protein,
          totalCarbsGrams: totals.carbs,
          totalFatGrams: totals.fats,
          items: input.items
            ? {
                create: resolvedItems.map((item) => ({
                  userFoodId: item.food.userFoodId,
                  externalFoodId: item.food.externalId,
                  foodNameSnapshot: item.food.name,
                  brandSnapshot: item.food.brand,
                  quantity: item.quantity,
                  unit: item.unit,
                  servingSize: item.food.servingSize,
                  calories: item.macros.calories,
                  proteinGrams: item.macros.protein,
                  carbsGrams: item.macros.carbs,
                  fatGrams: item.macros.fats,
                })),
              }
            : undefined,
        },
        include: { items: true },
      });
    });

    await this.progressService.recalculateForDate(userId, oldDate);
    await this.progressService.recalculateForDate(userId, toDateOnly(newLoggedAt));

    return this.serializeMealLog(updated);
  }

  async deleteLog(userId: string, mealLogId: string) {
    const existing = await this.prisma.mealLog.findFirst({
      where: { id: mealLogId, userId },
    });

    if (!existing) {
      throw new NotFoundException({
        code: 'MEAL_LOG_NOT_FOUND',
        message: 'Registro de refeicao nao encontrado.',
      });
    }

    await this.prisma.mealLog.delete({
      where: { id: mealLogId },
    });

    await this.progressService.recalculateForDate(userId, toDateOnly(existing.loggedAt));

    return {
      deleted: true,
    };
  }

  async deleteItem(userId: string, mealItemId: string) {
    const item = await this.prisma.mealItem.findFirst({
      where: {
        id: mealItemId,
        mealLog: {
          userId,
        },
      },
      include: {
        mealLog: true,
      },
    });

    if (!item) {
      throw new NotFoundException({
        code: 'MEAL_ITEM_NOT_FOUND',
        message: 'Item de refeicao nao encontrado.',
      });
    }

    await this.prisma.mealItem.delete({
      where: { id: mealItemId },
    });

    const remainingItems = await this.prisma.mealItem.findMany({
      where: { mealLogId: item.mealLogId },
    });

    const totals = remainingItems.reduce(
      (acc, current) => ({
        calories: acc.calories + current.calories,
        protein: acc.protein + current.proteinGrams,
        carbs: acc.carbs + current.carbsGrams,
        fats: acc.fats + current.fatGrams,
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 },
    );

    await this.prisma.mealLog.update({
      where: { id: item.mealLogId },
      data: {
        totalCalories: totals.calories,
        totalProteinGrams: totals.protein,
        totalCarbsGrams: totals.carbs,
        totalFatGrams: totals.fats,
      },
    });

    await this.progressService.recalculateForDate(userId, toDateOnly(item.mealLog.loggedAt));

    return {
      deleted: true,
    };
  }

  async duplicateLog(userId: string, mealLogId: string) {
    const existing = await this.prisma.mealLog.findFirst({
      where: { id: mealLogId, userId },
      include: { items: true },
    });

    if (!existing) {
      throw new NotFoundException({
        code: 'MEAL_LOG_NOT_FOUND',
        message: 'Registro de refeicao nao encontrado.',
      });
    }

    const duplicate = await this.prisma.mealLog.create({
      data: {
        userId,
        mealTemplateId: existing.mealTemplateId,
        duplicatedFromId: existing.id,
        loggedAt: new Date(),
        mealNameSnapshot: `${existing.mealNameSnapshot} (copia)`,
        scheduledTimeSnapshot: existing.scheduledTimeSnapshot,
        notes: existing.notes,
        totalCalories: existing.totalCalories,
        totalProteinGrams: existing.totalProteinGrams,
        totalCarbsGrams: existing.totalCarbsGrams,
        totalFatGrams: existing.totalFatGrams,
        items: {
          create: existing.items.map((item) => ({
            userFoodId: item.userFoodId,
            externalFoodId: item.externalFoodId,
            foodNameSnapshot: item.foodNameSnapshot,
            brandSnapshot: item.brandSnapshot,
            quantity: item.quantity,
            unit: item.unit,
            servingSize: item.servingSize,
            calories: item.calories,
            proteinGrams: item.proteinGrams,
            carbsGrams: item.carbsGrams,
            fatGrams: item.fatGrams,
          })),
        },
      },
      include: { items: true },
    });

    await this.progressService.recalculateForDate(userId, toDateOnly(duplicate.loggedAt));

    return this.serializeMealLog(duplicate);
  }

  async saveFavorite(userId: string, mealLogId: string) {
    const mealLog = await this.prisma.mealLog.findFirst({
      where: { id: mealLogId, userId },
      include: { items: true },
    });

    if (!mealLog) {
      throw new NotFoundException({
        code: 'MEAL_LOG_NOT_FOUND',
        message: 'Registro de refeicao nao encontrado.',
      });
    }

    const favorite = await this.prisma.favoriteMeal.create({
      data: {
        userId,
        name: mealLog.mealNameSnapshot,
        notes: mealLog.notes,
        items: mealLog.items.map((item) => ({
          name: item.foodNameSnapshot,
          quantity: item.quantity,
          unit: item.unit,
          calories: item.calories,
          protein: item.proteinGrams,
          carbs: item.carbsGrams,
          fats: item.fatGrams,
        })),
        totalCalories: mealLog.totalCalories,
        totalProteinGrams: mealLog.totalProteinGrams,
        totalCarbsGrams: mealLog.totalCarbsGrams,
        totalFatGrams: mealLog.totalFatGrams,
      },
    });

    return {
      id: favorite.id,
      saved: true,
    };
  }

  private async resolveFoodItem(userId: string, input: {
    foodId?: string;
    externalFoodId?: string;
    quantity: number;
    unit?: string;
  }) {
    const food = await this.foodsService.resolveFoodForMeal(userId, input);

    if (!food) {
      throw new BadRequestException({
        code: 'FOOD_REFERENCE_NOT_FOUND',
        message: 'Nao foi possivel localizar o alimento informado.',
      });
    }

    // Foods are now stored with nutrients normalized per 100g.
    const multiplier = input.quantity / 100;

    return {
      food,
      quantity: input.quantity,
      unit: input.unit ?? food.servingUnit,
      macros: {
        calories: Math.round(food.calories * multiplier * 10) / 10,
        protein: Math.round(food.proteinGrams * multiplier * 10) / 10,
        carbs: Math.round(food.carbsGrams * multiplier * 10) / 10,
        fats: Math.round(food.fatGrams * multiplier * 10) / 10,
      },
    };
  }

  private calculateTotals(
    items: Array<{
      macros: { calories: number; protein: number; carbs: number; fats: number };
    }>,
  ) {
    return items.reduce(
      (acc, item) => ({
        calories: acc.calories + item.macros.calories,
        protein: acc.protein + item.macros.protein,
        carbs: acc.carbs + item.macros.carbs,
        fats: acc.fats + item.macros.fats,
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 },
    );
  }

  private serializeMealLog(mealLog: {
    id: string;
    mealNameSnapshot: string;
    loggedAt: Date;
    notes: string | null;
    totalCalories: number;
    totalProteinGrams: number;
    totalCarbsGrams: number;
    totalFatGrams: number;
    items: Array<{
      id: string;
      foodNameSnapshot: string;
      quantity: number;
      unit: string;
      calories: number;
      proteinGrams: number;
      carbsGrams: number;
      fatGrams: number;
    }>;
  }) {
    return {
      id: mealLog.id,
      mealName: mealLog.mealNameSnapshot,
      loggedAt: mealLog.loggedAt.toISOString(),
      date: formatDateOnly(mealLog.loggedAt),
      notes: mealLog.notes,
      totals: {
        calories: mealLog.totalCalories,
        protein: mealLog.totalProteinGrams,
        carbs: mealLog.totalCarbsGrams,
        fats: mealLog.totalFatGrams,
      },
      items: mealLog.items.map((item) => ({
        id: item.id,
        mealLogId: mealLog.id,
        foodId: undefined,
        externalFoodId: undefined,
        name: item.foodNameSnapshot,
        quantity: item.quantity,
        unit: item.unit,
        macros: {
          calories: item.calories,
          protein: item.proteinGrams,
          carbs: item.carbsGrams,
          fats: item.fatGrams,
        },
      })),
    };
  }
}
