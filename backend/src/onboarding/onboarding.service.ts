import { Injectable, NotFoundException } from '@nestjs/common';
import { DietsService } from '../diets/diets.service';
import {
  activityLevelFromApi,
  activityLevelToApi,
  genderFromApi,
  genderToApi,
  goalFromApi,
  goalToApi,
} from '../common/utils/enum.utils';
import { PrismaService } from '../prisma/prisma.service';
import { CompleteOnboardingInput } from './dto/complete-onboarding.schema';
import { UpdateMealTemplatesInput } from './dto/update-meal-templates.schema';

@Injectable()
export class OnboardingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly dietsService: DietsService,
  ) {}

  async getStatus(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
    });

    return {
      hasCompletedOnboarding: Boolean(profile?.onboardingCompletedAt),
    };
  }

  async complete(userId: string, input: CompleteOnboardingInput) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Usuario nao encontrado.',
      });
    }

    await this.prisma.$transaction(async (transaction) => {
      await transaction.userProfile.upsert({
        where: { userId },
        update: {
          age: input.age,
          gender: genderFromApi[input.gender],
          currentWeightKg: input.weightKg,
          heightCm: input.heightCm,
          goal: goalFromApi[input.goal],
          activityLevel: activityLevelFromApi[input.activityLevel],
          restrictions: input.restrictions,
          preferences: input.preferences,
          targetMealsPerDay: input.meals.length,
          onboardingCompletedAt: new Date(),
        },
        create: {
          userId,
          age: input.age,
          gender: genderFromApi[input.gender],
          currentWeightKg: input.weightKg,
          heightCm: input.heightCm,
          goal: goalFromApi[input.goal],
          activityLevel: activityLevelFromApi[input.activityLevel],
          restrictions: input.restrictions,
          preferences: input.preferences,
          targetMealsPerDay: input.meals.length,
          onboardingCompletedAt: new Date(),
        },
      });

      await transaction.mealTemplate.deleteMany({
        where: { userId },
      });

      await transaction.mealTemplate.createMany({
        data: input.meals.map((meal, index) => ({
          userId,
          name: meal.name,
          scheduledTime: meal.time,
          position: index,
        })),
      });
    });

    await this.dietsService.regeneratePlans(userId);
    const plans = await this.dietsService.getOptions(userId);

    return {
      hasCompletedOnboarding: true,
      userProfile: {
        id: user.id,
        name: user.fullName,
        email: user.email,
        age: input.age,
        gender: genderToApi[genderFromApi[input.gender]],
        weight: input.weightKg,
        height: input.heightCm,
        goal: goalToApi[goalFromApi[input.goal]],
        activityLevel: activityLevelToApi[activityLevelFromApi[input.activityLevel]],
        restrictions: input.restrictions,
        preferences: input.preferences,
      },
      mealTemplates: input.meals.map((meal, index) => ({
        name: meal.name,
        time: meal.time,
        position: index,
      })),
      dietOptions: plans.options.map((plan) => ({
        id: plan.id,
        strategy: plan.strategy,
        targetCalories: plan.targetCalories,
        macros: plan.macros,
        distribution: plan.distribution,
        description: plan.description,
      })),
    };
  }

  async updateMealTemplates(userId: string, input: UpdateMealTemplatesInput) {
    await this.prisma.$transaction(async (transaction) => {
      await transaction.mealTemplate.deleteMany({
        where: { userId },
      });

      await transaction.mealTemplate.createMany({
        data: input.meals.map((meal, index) => ({
          userId,
          name: meal.name,
          scheduledTime: meal.time,
          position: index,
        })),
      });

      await transaction.userProfile.updateMany({
        where: { userId },
        data: {
          targetMealsPerDay: input.meals.length,
        },
      });
    });

    const plans = await this.dietsService.regeneratePlans(userId);

    return {
      mealTemplates: input.meals.map((meal, index) => ({
        name: meal.name,
        time: meal.time,
        position: index,
      })),
      dietOptions: plans.map((plan) => ({
        id: plan.id,
        strategy: plan.strategy,
        targetCalories: plan.targetCalories,
        macros: {
          protein: plan.targetProteinGrams,
          carbs: plan.targetCarbsGrams,
          fats: plan.targetFatGrams,
          calories: plan.targetCalories,
        },
      })),
    };
  }
}
