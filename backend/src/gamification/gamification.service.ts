import { Injectable } from '@nestjs/common';
import { AchievementCode } from '@prisma/client';
import {
  addDays,
  formatDateOnly,
  subtractDays,
  toDateOnly,
} from '../common/utils/date.utils';
import { getLevelFromTotalScore, calculateDailyScore } from '../common/utils/nutrition.utils';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GamificationService {
  constructor(private readonly prisma: PrismaService) {}

  async refreshForDate(userId: string, date: Date) {
    const [progress, user] = await Promise.all([
      this.prisma.dailyProgress.findUnique({
        where: { userId_date: { userId, date } },
      }),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { scoreBalanceAdjustment: true },
      }),
    ]);

    if (!progress) {
      return null;
    }

    const scorePayload = calculateDailyScore({
      consumedCalories: progress.consumedCalories,
      targetCalories: progress.targetCalories,
      consumedProtein: progress.consumedProteinGrams,
      targetProtein: progress.targetProteinGrams,
      consumedCarbs: progress.consumedCarbsGrams,
      targetCarbs: progress.targetCarbsGrams,
      consumedFat: progress.consumedFatGrams,
      targetFat: progress.targetFatGrams,
      mealsCompleted: progress.mealsCompleted,
      totalMeals: progress.totalMeals,
    });

    const qualifiesForStreak = scorePayload.score >= 70 && progress.mealsCompleted > 0;
    const previousDay = subtractDays(date, 1);
    const previousScore = await this.prisma.dailyScore.findUnique({
      where: { userId_date: { userId, date: previousDay } },
    });
    const streakCount = qualifiesForStreak ? (previousScore?.streakCount ?? 0) + 1 : 0;
    const consistencyBonus = progress.mealsCompleted >= progress.totalMeals && progress.totalMeals > 0 ? 5 : 0;

    const weekStart = subtractDays(date, 6);
    const previousWeekScores = await this.prisma.dailyScore.findMany({
      where: {
        userId,
        date: {
          gte: weekStart,
          lt: date,
        },
      },
      select: { score: true },
    });

    const weeklyScore =
      previousWeekScores.reduce((acc, entry) => acc + entry.score, 0) +
      scorePayload.score +
      consistencyBonus;

    await this.prisma.dailyScore.upsert({
      where: { userId_date: { userId, date } },
      update: {
        progressId: progress.id,
        score: scorePayload.score,
        weeklyScore,
        consistencyBonus,
        streakCount,
        breakdown: scorePayload.breakdown,
      },
      create: {
        userId,
        progressId: progress.id,
        date,
        score: scorePayload.score,
        weeklyScore,
        consistencyBonus,
        streakCount,
        level: 1,
        breakdown: scorePayload.breakdown,
      },
    });

    const totalAggregate = await this.prisma.dailyScore.aggregate({
      where: { userId },
      _sum: { score: true },
    });
    const totalScore = Math.max(0, (totalAggregate._sum.score ?? 0) + (user?.scoreBalanceAdjustment ?? 0));
    const level = getLevelFromTotalScore(totalScore);

    await this.prisma.dailyScore.update({
      where: { userId_date: { userId, date } },
      data: { level },
    });

    await this.syncAchievements(userId);

    return {
      score: scorePayload.score,
      weeklyScore,
      streakCount,
      level,
    };
  }

  async getSummary(userId: string) {
    await this.syncAchievements(userId);

    const today = toDateOnly(new Date());
    const [todayScore, totalScores, latestScore, achievements, user] = await Promise.all([
      this.prisma.dailyScore.findUnique({
        where: { userId_date: { userId, date: today } },
      }),
      this.prisma.dailyScore.aggregate({
        where: { userId },
        _sum: { score: true },
      }),
      this.prisma.dailyScore.findFirst({
        where: { userId },
        orderBy: { date: 'desc' },
      }),
      this.prisma.userAchievement.count({
        where: { userId },
      }),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { scoreBalanceAdjustment: true },
      }),
    ]);

    const totalScore = Math.max(0, (totalScores._sum.score ?? 0) + (user?.scoreBalanceAdjustment ?? 0));
    const level = getLevelFromTotalScore(totalScore);
    const nextLevelScore = level * 500;

    return {
      totalScore,
      currentLevel: level,
      nextLevelScore,
      currentStreak: latestScore?.streakCount ?? 0,
      todayScore: todayScore?.score ?? 0,
      unlockedAchievements: achievements,
    };
  }

  async getAchievements(userId: string) {
    await this.syncAchievements(userId);

    const [definitions, unlocked] = await Promise.all([
      this.prisma.achievementDefinition.findMany({
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.userAchievement.findMany({
        where: { userId },
        include: { achievement: true },
      }),
    ]);

    const unlockedIds = new Set(unlocked.map((entry) => entry.achievementId));

    return {
      unlocked: unlocked.map((entry) => ({
        id: entry.achievement.code.toLowerCase(),
        name: entry.achievement.name,
        description: entry.achievement.description,
        icon: entry.achievement.icon,
        points: entry.achievement.points,
        unlockedAt: entry.unlockedAt.toISOString(),
      })),
      locked: definitions
        .filter((definition) => !unlockedIds.has(definition.id))
        .map((definition) => ({
          id: definition.code.toLowerCase(),
          name: definition.name,
          description: definition.description,
          icon: definition.icon,
          points: definition.points,
        })),
    };
  }

  async getHistory(userId: string, days = 30) {
    const history = await this.prisma.dailyScore.findMany({
      where: {
        userId,
        date: {
          gte: subtractDays(toDateOnly(new Date()), Math.max(days - 1, 0)),
        },
      },
      orderBy: { date: 'desc' },
    });

    return history.map((entry) => ({
      date: formatDateOnly(entry.date),
      score: entry.score,
      weeklyScore: entry.weeklyScore,
      streakCount: entry.streakCount,
      level: entry.level,
    }));
  }

  async syncAchievements(userId: string) {
    const [
      achievementDefinitions,
      mealCount,
      scoreAggregate,
      proteinDays,
      breakfastLogs,
      friendCount,
      allScores,
      usersScores,
      users,
    ] = await Promise.all([
      this.prisma.achievementDefinition.findMany(),
      this.prisma.mealLog.count({ where: { userId } }),
      this.prisma.dailyScore.aggregate({
        where: { userId },
        _max: { streakCount: true, score: true },
      }),
      this.prisma.dailyProgress.findMany({
        where: {
          userId,
        },
        orderBy: { date: 'desc' },
        take: 7,
      }),
      this.prisma.mealLog.findMany({
        where: {
          userId,
          loggedAt: {
            gte: subtractDays(toDateOnly(new Date()), 90),
          },
        },
        select: {
          loggedAt: true,
          mealNameSnapshot: true,
        },
      }),
      this.prisma.friendship.count({ where: { userId } }),
      this.prisma.dailyScore.findMany({
        where: { userId },
        orderBy: { date: 'desc' },
        take: 365,
      }),
      this.prisma.dailyScore.findMany({
        select: { userId: true, score: true },
      }),
      this.prisma.user.findMany({
        select: { id: true, scoreBalanceAdjustment: true },
      }),
    ]);

    const totalScoresByUser = new Map<string, number>();

    for (const entry of usersScores) {
      totalScoresByUser.set(entry.userId, (totalScoresByUser.get(entry.userId) ?? 0) + entry.score);
    }

    for (const user of users) {
      totalScoresByUser.set(
        user.id,
        Math.max(0, (totalScoresByUser.get(user.id) ?? 0) + user.scoreBalanceAdjustment),
      );
    }

    const ranking = [...totalScoresByUser.entries()]
      .sort((a, b) => b[1] - a[1])
      .findIndex(([entryUserId]) => entryUserId === userId);

    const earlyBirdDates = new Set(
      breakfastLogs
        .filter((entry) => {
          const hour = entry.loggedAt.getHours();
          return (
            hour < 8 &&
            entry.mealNameSnapshot.toLowerCase().includes('cafe')
          );
        })
        .map((entry) => formatDateOnly(entry.loggedAt)),
    );

    const achievementChecks: Record<AchievementCode, boolean> = {
      FIRST_MEAL: mealCount >= 1,
      WEEK_STREAK: (scoreAggregate._max.streakCount ?? 0) >= 7,
      PERFECT_DAY: (scoreAggregate._max.score ?? 0) >= 95,
      MONTH_WARRIOR: (scoreAggregate._max.streakCount ?? 0) >= 30,
      PROTEIN_MASTER:
        proteinDays.length >= 7 &&
        proteinDays.every((entry) => entry.consumedProteinGrams >= entry.targetProteinGrams),
      EARLY_BIRD: earlyBirdDates.size >= 5,
      SOCIAL_BUTTERFLY: friendCount >= 5,
      TOP_10: ranking >= 0 && ranking < 10,
    };

    for (const definition of achievementDefinitions) {
      if (!achievementChecks[definition.code]) {
        continue;
      }

      await this.prisma.userAchievement.upsert({
        where: {
          userId_achievementId: {
            userId,
            achievementId: definition.id,
          },
        },
        update: {},
        create: {
          userId,
          achievementId: definition.id,
        },
      });
    }

    return {
      synced: true,
      evaluatedAt: formatDateOnly(toDateOnly(new Date())),
      daysConsidered: allScores.length,
    };
  }
}
