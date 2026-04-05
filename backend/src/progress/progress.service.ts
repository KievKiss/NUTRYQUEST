import { Injectable } from '@nestjs/common';
import { GamificationService } from '../gamification/gamification.service';
import {
  addDays,
  formatDateOnly,
  getWeekRange,
  parseMonth,
  subtractDays,
  toDateOnly,
} from '../common/utils/date.utils';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWeightLogInput } from './dto/create-weight-log.schema';

@Injectable()
export class ProgressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gamificationService: GamificationService,
  ) {}

  async recalculateForDate(userId: string, inputDate: Date) {
    const date = toDateOnly(inputDate);
    const nextDate = addDays(date, 1);

    const [selectedDiet, mealTemplates, mealLogs] = await Promise.all([
      this.prisma.dietPlan.findFirst({
        where: { userId, isSelected: true },
      }),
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
      }),
    ]);

    const totals = mealLogs.flatMap((mealLog) => mealLog.items).reduce(
      (acc, item) => ({
        calories: acc.calories + item.calories,
        protein: acc.protein + item.proteinGrams,
        carbs: acc.carbs + item.carbsGrams,
        fats: acc.fats + item.fatGrams,
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 },
    );

    const completedMeals = new Set(
      mealLogs
        .filter((mealLog) => mealLog.items.length > 0)
        .map((mealLog) => mealLog.mealTemplateId ?? mealLog.mealNameSnapshot),
    ).size;

    const targetCalories = selectedDiet?.targetCalories ?? 0;
    const adherencePercentage =
      targetCalories > 0
        ? Math.max(0, Math.round(100 - (Math.abs(totals.calories - targetCalories) / targetCalories) * 100))
        : 0;

    const progress = await this.prisma.dailyProgress.upsert({
      where: { userId_date: { userId, date } },
      update: {
        dietPlanId: selectedDiet?.id ?? null,
        targetCalories,
        consumedCalories: totals.calories,
        targetProteinGrams: selectedDiet?.targetProteinGrams ?? 0,
        consumedProteinGrams: totals.protein,
        targetCarbsGrams: selectedDiet?.targetCarbsGrams ?? 0,
        consumedCarbsGrams: totals.carbs,
        targetFatGrams: selectedDiet?.targetFatGrams ?? 0,
        consumedFatGrams: totals.fats,
        mealsCompleted: completedMeals,
        totalMeals: mealTemplates.length,
        adherencePercentage,
        mealBreakdown: mealLogs.map((mealLog) => ({
          mealLogId: mealLog.id,
          mealTemplateId: mealLog.mealTemplateId,
          mealName: mealLog.mealNameSnapshot,
          totalCalories: mealLog.totalCalories,
          totalProteinGrams: mealLog.totalProteinGrams,
          totalCarbsGrams: mealLog.totalCarbsGrams,
          totalFatGrams: mealLog.totalFatGrams,
          itemCount: mealLog.items.length,
        })),
      },
      create: {
        userId,
        date,
        dietPlanId: selectedDiet?.id ?? null,
        targetCalories,
        consumedCalories: totals.calories,
        targetProteinGrams: selectedDiet?.targetProteinGrams ?? 0,
        consumedProteinGrams: totals.protein,
        targetCarbsGrams: selectedDiet?.targetCarbsGrams ?? 0,
        consumedCarbsGrams: totals.carbs,
        targetFatGrams: selectedDiet?.targetFatGrams ?? 0,
        consumedFatGrams: totals.fats,
        mealsCompleted: completedMeals,
        totalMeals: mealTemplates.length,
        adherencePercentage,
        mealBreakdown: mealLogs.map((mealLog) => ({
          mealLogId: mealLog.id,
          mealTemplateId: mealLog.mealTemplateId,
          mealName: mealLog.mealNameSnapshot,
          totalCalories: mealLog.totalCalories,
          totalProteinGrams: mealLog.totalProteinGrams,
          totalCarbsGrams: mealLog.totalCarbsGrams,
          totalFatGrams: mealLog.totalFatGrams,
          itemCount: mealLog.items.length,
        })),
      },
      include: { dailyScore: true },
    });

    await this.gamificationService.refreshForDate(userId, date);

    const updatedProgress = await this.prisma.dailyProgress.findUnique({
      where: { userId_date: { userId, date } },
      include: { dailyScore: true },
    });

    return updatedProgress;
  }

  async getDaily(userId: string, rawDate?: string) {
    const date = rawDate ? toDateOnly(rawDate) : toDateOnly(new Date());
    const progress =
      (await this.prisma.dailyProgress.findUnique({
        where: { userId_date: { userId, date } },
        include: { dailyScore: true },
      })) ?? (await this.recalculateForDate(userId, date));

    return progress ? this.serializeDailyProgress(progress) : null;
  }

  async getWeekly(userId: string, rawStartDate?: string) {
    const today = toDateOnly(new Date());
    const defaultRange = getWeekRange(today);
    const start = rawStartDate ? toDateOnly(rawStartDate) : defaultRange.start;
    const end = addDays(start, 6);

    const [progressEntries, scoreEntries, selectedDiet] = await Promise.all([
      this.prisma.dailyProgress.findMany({
        where: {
          userId,
          date: {
            gte: start,
            lte: end,
          },
        },
        orderBy: { date: 'asc' },
      }),
      this.prisma.dailyScore.findMany({
        where: {
          userId,
          date: {
            gte: start,
            lte: end,
          },
        },
        orderBy: { date: 'asc' },
      }),
      this.prisma.dietPlan.findFirst({
        where: { userId, isSelected: true },
      }),
    ]);

    const result = [];

    for (let index = 0; index < 7; index += 1) {
      const date = addDays(start, index);
      const progress = progressEntries.find((entry) => entry.date.getTime() === date.getTime());
      const score = scoreEntries.find((entry) => entry.date.getTime() === date.getTime());

      result.push({
        date: formatDateOnly(date),
        calories: progress?.consumedCalories ?? 0,
        target: progress?.targetCalories ?? selectedDiet?.targetCalories ?? 0,
        protein: progress?.consumedProteinGrams ?? 0,
        carbs: progress?.consumedCarbsGrams ?? 0,
        fats: progress?.consumedFatGrams ?? 0,
        score: score?.score ?? 0,
      });
    }

    return result;
  }

  async getMonthly(userId: string, rawMonth?: string) {
    const defaultMonth = formatDateOnly(toDateOnly(new Date())).slice(0, 7);
    const { start, end } = parseMonth(rawMonth ?? defaultMonth);

    const [progressEntries, weightLogs] = await Promise.all([
      this.prisma.dailyProgress.findMany({
        where: {
          userId,
          date: {
            gte: start,
            lte: end,
          },
        },
        include: { dailyScore: true },
        orderBy: { date: 'asc' },
      }),
      this.prisma.weightLog.findMany({
        where: {
          userId,
          loggedAt: {
            gte: start,
            lte: end,
          },
        },
        orderBy: { loggedAt: 'asc' },
      }),
    ]);

    const weeklyBuckets = new Map<number, { calories: number[]; score: number[] }>();

    for (const entry of progressEntries) {
      const week = Math.floor((entry.date.getUTCDate() - 1) / 7) + 1;

      if (!weeklyBuckets.has(week)) {
        weeklyBuckets.set(week, { calories: [], score: [] });
      }

      const bucket = weeklyBuckets.get(week)!;
      bucket.calories.push(entry.consumedCalories);
      bucket.score.push(entry.dailyScore?.score ?? 0);
    }

    return [...weeklyBuckets.entries()].map(([week, bucket]) => ({
      week: `Sem ${week}`,
      avgCalories: average(bucket.calories),
      avgScore: average(bucket.score),
      weight: weightLogs.find((entry) => Math.floor((entry.loggedAt.getUTCDate() - 1) / 7) + 1 === week)
        ?.weightKg ?? null,
    }));
  }

  async listWeightLogs(userId: string) {
    const logs = await this.prisma.weightLog.findMany({
      where: { userId },
      orderBy: { loggedAt: 'desc' },
    });

    return logs.map((entry) => ({
      id: entry.id,
      date: formatDateOnly(entry.loggedAt),
      weightKg: entry.weightKg,
      notes: entry.notes,
    }));
  }

  async createWeightLog(userId: string, input: CreateWeightLogInput) {
    const loggedAt = input.loggedAt ? toDateOnly(input.loggedAt) : toDateOnly(new Date());

    const entry = await this.prisma.weightLog.create({
      data: {
        userId,
        loggedAt,
        weightKg: input.weightKg,
        notes: input.notes,
      },
    });

    await this.prisma.userProfile.updateMany({
      where: { userId },
      data: { currentWeightKg: input.weightKg },
    });

    return {
      id: entry.id,
      date: formatDateOnly(entry.loggedAt),
      weightKg: entry.weightKg,
      notes: entry.notes,
    };
  }

  private serializeDailyProgress(progress: {
    date: Date;
    consumedCalories: number;
    targetCalories: number;
    consumedProteinGrams: number;
    targetProteinGrams: number;
    consumedCarbsGrams: number;
    targetCarbsGrams: number;
    consumedFatGrams: number;
    targetFatGrams: number;
    mealsCompleted: number;
    totalMeals: number;
    adherencePercentage: number;
    mealBreakdown: unknown;
    dailyScore?: { score: number } | null;
  }) {
    return {
      date: formatDateOnly(progress.date),
      consumedCalories: progress.consumedCalories,
      targetCalories: progress.targetCalories,
      macros: {
        protein: progress.consumedProteinGrams,
        carbs: progress.consumedCarbsGrams,
        fats: progress.consumedFatGrams,
        calories: progress.consumedCalories,
      },
      targetMacros: {
        protein: progress.targetProteinGrams,
        carbs: progress.targetCarbsGrams,
        fats: progress.targetFatGrams,
        calories: progress.targetCalories,
      },
      score: progress.dailyScore?.score ?? 0,
      mealsCompleted: progress.mealsCompleted,
      totalMeals: progress.totalMeals,
      adherencePercentage: progress.adherencePercentage,
      mealBreakdown: progress.mealBreakdown,
    };
  }
}

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return Math.round(values.reduce((acc, value) => acc + value, 0) / values.length);
}
