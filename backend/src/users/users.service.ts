import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ActivityLevel, Gender, GoalType, Prisma } from '@prisma/client';
import {
  AVATAR_UPLOAD_DIR,
  buildManagedAvatarPath,
  deleteManagedAvatarFile,
  resolvePublicAvatarUrl,
} from '../common/utils/avatar.utils';
import { addDays, formatDateOnly, toDateOnly } from '../common/utils/date.utils';
import {
  activityLevelFromApi,
  activityLevelToApi,
  dietStrategyTitle,
  dietStrategyToApi,
  genderFromApi,
  genderToApi,
  goalFromApi,
  goalToApi,
} from '../common/utils/enum.utils';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileInput } from './users.schemas';

type AvatarUploadInput = {
  originalName: string;
  mimeType: string;
  extension: string;
  generatedFileName: string;
  buffer: Buffer;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getBootstrap(userId: string) {
    const today = toDateOnly(new Date());
    const tomorrow = addDays(today, 1);

    const [user, activeDiet, progress, achievements, mealTemplates, mealLogs, friendships, latestScore, maxScore] =
      await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          include: { profile: true },
        }),
        this.prisma.dietPlan.findFirst({
          where: { userId, isSelected: true },
          include: {
            distributions: {
              include: { mealTemplate: true },
              orderBy: { position: 'asc' },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.dailyProgress.findUnique({
          where: { userId_date: { userId, date: today } },
          include: { dailyScore: true },
        }),
        this.prisma.userAchievement.findMany({
          where: { userId },
          include: { achievement: true },
          orderBy: { unlockedAt: 'desc' },
        }),
        this.prisma.mealTemplate.findMany({
          where: { userId, isActive: true },
          orderBy: { position: 'asc' },
        }),
        this.prisma.mealLog.findMany({
          where: {
            userId,
            loggedAt: {
              gte: today,
              lt: tomorrow,
            },
          },
          include: { items: true },
          orderBy: { loggedAt: 'asc' },
        }),
        this.prisma.friendship.findMany({
          where: { userId },
          include: {
            friend: {
              select: {
                id: true,
                fullName: true,
                nickname: true,
                friendCode: true,
                avatarUrl: true,
                scoreBalanceAdjustment: true,
              },
            },
          },
        }),
        this.prisma.dailyScore.findFirst({
          where: { userId },
          orderBy: { date: 'desc' },
        }),
        this.prisma.dailyScore.aggregate({
          where: { userId },
          _max: { streakCount: true },
        }),
      ]);

    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Usuario nao encontrado.',
      });
    }

    const friendIds = friendships.map((friendship) => friendship.friendId);
    const friendScores = friendIds.length
      ? await this.prisma.dailyScore.findMany({
          where: { userId: { in: friendIds } },
          select: { userId: true, score: true, streakCount: true, date: true },
          orderBy: { date: 'desc' },
        })
      : [];

    const meals = mealTemplates.map((mealTemplate) => {
      const logsForTemplate = mealLogs.filter((mealLog) => mealLog.mealTemplateId === mealTemplate.id);
      const items = logsForTemplate.flatMap((mealLog) => mealLog.items);

      return {
        id: mealTemplate.id,
        mealLogId: logsForTemplate[logsForTemplate.length - 1]?.id ?? null,
        name: mealTemplate.name,
        scheduledTime: mealTemplate.scheduledTime,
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

    const streak = {
      current: latestScore?.streakCount ?? 0,
      best: maxScore._max.streakCount ?? 0,
      lastUpdate: latestScore ? formatDateOnly(latestScore.date) : null,
    };

    return {
      user: {
        id: user.id,
        name: user.fullName,
        nickname: user.nickname ?? null,
        email: user.email,
        avatar: resolvePublicAvatarUrl(user.avatarUrl),
        friendCode: user.friendCode,
      },
      hasCompletedOnboarding: Boolean(user.profile?.onboardingCompletedAt),
      userProfile: user.profile
        ? {
            id: user.id,
            name: user.fullName,
            nickname: user.nickname ?? null,
            email: user.email,
            avatar: resolvePublicAvatarUrl(user.avatarUrl),
            friendCode: user.friendCode,
            age: user.profile.age,
            gender: genderToApi[user.profile.gender],
            weight: user.profile.currentWeightKg,
            height: user.profile.heightCm,
            goal: goalToApi[user.profile.goal],
            activityLevel: activityLevelToApi[user.profile.activityLevel],
            restrictions: user.profile.restrictions,
            preferences: user.profile.preferences,
          }
        : null,
      currentDiet: activeDiet
        ? {
            id: activeDiet.id,
            type: dietStrategyToApi[activeDiet.strategy],
            dailyCalories: activeDiet.targetCalories,
            macros: {
              protein: activeDiet.targetProteinGrams,
              carbs: activeDiet.targetCarbsGrams,
              fats: activeDiet.targetFatGrams,
              calories: activeDiet.targetCalories,
            },
            description: dietStrategyTitle[activeDiet.strategy],
            strategy: activeDiet.description,
            distribution: activeDiet.distributions.map((distribution) => ({
              mealTemplateId: distribution.mealTemplateId,
              mealName: distribution.mealTemplate.name,
              scheduledTime: distribution.mealTemplate.scheduledTime,
              calories: distribution.calories,
              protein: distribution.proteinGrams,
              carbs: distribution.carbsGrams,
              fats: distribution.fatGrams,
            })),
          }
        : null,
      meals,
      dailyProgress: progress
        ? {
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
          }
        : null,
      streak,
      friends: friendships.map((friendship) => {
        const aggregates = friendScores.filter((entry) => entry.userId === friendship.friendId);
        const totalScore = Math.max(
          0,
          aggregates.reduce((acc, entry) => acc + entry.score, 0) +
            friendship.friend.scoreBalanceAdjustment,
        );
        const currentStreak = aggregates[0]?.streakCount ?? 0;

        return {
          id: friendship.friend.id,
          name: friendship.friend.fullName,
          nickname: friendship.friend.nickname ?? null,
          friendCode: friendship.friend.friendCode,
          avatar: resolvePublicAvatarUrl(friendship.friend.avatarUrl),
          score: totalScore,
          streak: currentStreak,
          status: 'accepted',
        };
      }),
      achievements: achievements.map((entry) => ({
        id: entry.achievement.code.toLowerCase(),
        name: entry.achievement.name,
        description: entry.achievement.description,
        icon: entry.achievement.icon,
        unlockedAt: entry.unlockedAt.toISOString(),
      })),
    };
  }

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!existingUser) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Usuario nao encontrado.',
      });
    }

    if (input.email && input.email.toLowerCase() !== existingUser.email) {
      const conflict = await this.prisma.user.findUnique({
        where: { email: input.email.toLowerCase() },
      });

      if (conflict) {
        throw new BadRequestException({
          code: 'EMAIL_ALREADY_IN_USE',
          message: 'Ja existe uma conta com este e-mail.',
        });
      }
    }

    const normalizedNickname =
      input.nickname !== undefined ? input.nickname.trim() : existingUser.nickname ?? undefined;

    if (
      input.nickname !== undefined &&
      normalizedNickname &&
      normalizedNickname.toLowerCase() !== (existingUser.nickname ?? '').toLowerCase()
    ) {
      const nicknameConflict = await this.prisma.user.findFirst({
        where: {
          id: { not: userId },
          nickname: {
            equals: normalizedNickname,
            mode: 'insensitive',
          },
        },
      });

      if (nicknameConflict) {
        throw new BadRequestException({
          code: 'NICKNAME_ALREADY_IN_USE',
          message: 'Esse apelido ja esta em uso.',
        });
      }
    }

    const userData: Prisma.UserUpdateInput = {};
    let previousManagedAvatarToDelete: string | null = null;

    if (input.name) {
      userData.fullName = input.name.trim();
    }

    if (input.email) {
      userData.email = input.email.toLowerCase();
    }

    if (input.nickname !== undefined) {
      userData.nickname = normalizedNickname || null;
    }

    if (input.avatarUrl !== undefined) {
      const nextAvatarUrl = input.avatarUrl.trim() ? input.avatarUrl.trim() : null;

      if (nextAvatarUrl !== existingUser.avatarUrl) {
        previousManagedAvatarToDelete = existingUser.avatarUrl;
      }

      userData.avatarUrl = nextAvatarUrl;
    }

    const profileData: Prisma.UserProfileUncheckedCreateInput = {
      userId,
      age: input.age ?? existingUser.profile?.age ?? 25,
      gender: input.gender
        ? genderFromApi[input.gender]
        : existingUser.profile?.gender ?? Gender.OTHER,
      currentWeightKg: input.weightKg ?? existingUser.profile?.currentWeightKg ?? 70,
      heightCm: input.heightCm ?? existingUser.profile?.heightCm ?? 170,
      activityLevel: input.activityLevel
        ? activityLevelFromApi[input.activityLevel]
        : existingUser.profile?.activityLevel ?? ActivityLevel.MODERATE,
      goal: input.goal ? goalFromApi[input.goal] : existingUser.profile?.goal ?? GoalType.RECOMPOSITION,
      preferences: input.preferences ?? existingUser.profile?.preferences ?? [],
      restrictions: input.restrictions ?? existingUser.profile?.restrictions ?? [],
      targetMealsPerDay: existingUser.profile?.targetMealsPerDay ?? 3,
      onboardingCompletedAt: existingUser.profile?.onboardingCompletedAt ?? null,
    };

    const [user, profile] = await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: userId },
        data: userData,
      }),
      this.prisma.userProfile.upsert({
        where: { userId },
        update: {
          age: profileData.age,
          gender: profileData.gender,
          currentWeightKg: profileData.currentWeightKg,
          heightCm: profileData.heightCm,
          activityLevel: profileData.activityLevel,
          goal: profileData.goal,
          preferences: profileData.preferences,
          restrictions: profileData.restrictions,
        },
        create: profileData,
      }),
    ]);

    await deleteManagedAvatarFile(previousManagedAvatarToDelete);

    return {
      user: {
        id: user.id,
        name: user.fullName,
        nickname: user.nickname ?? null,
        email: user.email,
        avatar: resolvePublicAvatarUrl(user.avatarUrl),
        friendCode: user.friendCode,
      },
      userProfile: {
        id: user.id,
        name: user.fullName,
        nickname: user.nickname ?? null,
        email: user.email,
        avatar: resolvePublicAvatarUrl(user.avatarUrl),
        friendCode: user.friendCode,
        age: profile.age,
        gender: genderToApi[profile.gender],
        weight: profile.currentWeightKg,
        height: profile.heightCm,
        goal: goalToApi[profile.goal],
        activityLevel: activityLevelToApi[profile.activityLevel],
        preferences: profile.preferences,
        restrictions: profile.restrictions,
      },
    };
  }

  async uploadAvatar(userId: string, input: AvatarUploadInput) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Usuario nao encontrado.',
      });
    }

    const storedPath = buildManagedAvatarPath(input.generatedFileName);
    const filePath = join(AVATAR_UPLOAD_DIR, input.generatedFileName);

    await mkdir(AVATAR_UPLOAD_DIR, { recursive: true });
    await writeFile(filePath, input.buffer);

    try {
      const updatedUser = await this.prisma.user.update({
        where: { id: userId },
        data: {
          avatarUrl: storedPath,
        },
      });

      await deleteManagedAvatarFile(user.avatarUrl);

      return {
        user: {
          id: updatedUser.id,
          name: updatedUser.fullName,
          nickname: updatedUser.nickname ?? null,
          email: updatedUser.email,
          avatar: resolvePublicAvatarUrl(updatedUser.avatarUrl),
          friendCode: updatedUser.friendCode,
        },
        avatarUrl: resolvePublicAvatarUrl(updatedUser.avatarUrl),
      };
    } catch (error) {
      await deleteManagedAvatarFile(storedPath);
      throw error;
    }
  }

  async deleteAccount(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarUrl: true },
    });

    await this.prisma.user.delete({
      where: { id: userId },
    });

    await deleteManagedAvatarFile(user?.avatarUrl);

    return {
      deleted: true,
    };
  }
}
