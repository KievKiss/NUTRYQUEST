import { ActivityLevel, DietStrategy, GoalType, Prisma, UserProfile } from '@prisma/client';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { buildMealDistribution, calculateDietTargets } from '../common/utils/nutrition.utils';
import { PrismaService } from '../prisma/prisma.service';
import { SelectDietInput } from './diets.schemas';
import { toDateOnly } from '../common/utils/date.utils';
import { dietStrategyTitle, dietStrategyToApi, goalToApi } from '../common/utils/enum.utils';

const FREE_DIET_SWITCHES = 3;
const DIET_SWITCH_PENALTY_POINTS = 50;

@Injectable()
export class DietsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOptions(userId: string) {
    const [plans, profile] = await Promise.all([
      this.ensurePlans(userId),
      this.prisma.userProfile.findUnique({ where: { userId } }),
    ]);
    const currentPlan = plans.find((plan) => plan.isSelected) ?? null;

    if (!profile) {
      throw new BadRequestException({
        code: 'ONBOARDING_REQUIRED',
        message: 'Complete o onboarding antes de gerar dietas.',
      });
    }

    const recommendation = this.buildRecommendation(profile);

    return {
      recommendedStrategy: dietStrategyToApi[recommendation.strategy],
      recommendedReason: recommendation.reason,
      selectedPlanId: currentPlan?.id ?? null,
      changePolicy: {
        changesMade: profile.dietSwitchCount,
        freeChangesRemaining: Math.max(FREE_DIET_SWITCHES - profile.dietSwitchCount, 0),
        penaltyStartsAfter: FREE_DIET_SWITCHES,
        penaltyPoints: DIET_SWITCH_PENALTY_POINTS,
      },
      options: plans.map((plan) => this.serializePlan(plan)),
    };
  }

  async getCurrent(userId: string) {
    const plan = await this.prisma.dietPlan.findFirst({
      where: { userId, isSelected: true },
      include: {
        distributions: {
          include: { mealTemplate: true },
          orderBy: { position: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return plan ? this.serializePlan(plan) : null;
  }

  async regeneratePlans(userId: string) {
    await this.prisma.dietPlanDistribution.deleteMany({
      where: {
        dietPlan: {
          userId,
        },
      },
    });

    await this.prisma.dietPlan.deleteMany({
      where: { userId },
    });

    return this.ensurePlans(userId, true);
  }

  async selectDiet(userId: string, input: SelectDietInput) {
    const [plan, currentPlan, profile] = await Promise.all([
      this.prisma.dietPlan.findFirst({
        where: { id: input.dietPlanId, userId },
        include: {
          distributions: {
            include: { mealTemplate: true },
            orderBy: { position: 'asc' },
          },
        },
      }),
      this.prisma.dietPlan.findFirst({
        where: { userId, isSelected: true },
        select: { id: true },
      }),
      this.prisma.userProfile.findUnique({
        where: { userId },
        select: { dietSwitchCount: true },
      }),
    ]);

    if (!plan) {
      throw new NotFoundException({
        code: 'DIET_PLAN_NOT_FOUND',
        message: 'Plano de dieta nao encontrado.',
      });
    }

    if (!profile) {
      throw new BadRequestException({
        code: 'ONBOARDING_REQUIRED',
        message: 'Complete o onboarding antes de selecionar uma dieta.',
      });
    }

    const isSwitch = Boolean(currentPlan && currentPlan.id !== plan.id);
    const nextSwitchCount = isSwitch ? profile.dietSwitchCount + 1 : profile.dietSwitchCount;
    const penaltyApplied =
      isSwitch && nextSwitchCount > FREE_DIET_SWITCHES ? DIET_SWITCH_PENALTY_POINTS : 0;

    const today = toDateOnly(new Date());
    const mealCount = plan.distributions.length;
    const operations: Prisma.PrismaPromise<unknown>[] = [
      this.prisma.dailyProgress.upsert({
        where: { userId_date: { userId, date: today } },
        update: {
          dietPlanId: plan.id,
          targetCalories: plan.targetCalories,
          targetProteinGrams: plan.targetProteinGrams,
          targetCarbsGrams: plan.targetCarbsGrams,
          targetFatGrams: plan.targetFatGrams,
          totalMeals: mealCount,
        },
        create: {
          userId,
          dietPlanId: plan.id,
          date: today,
          targetCalories: plan.targetCalories,
          targetProteinGrams: plan.targetProteinGrams,
          targetCarbsGrams: plan.targetCarbsGrams,
          targetFatGrams: plan.targetFatGrams,
          totalMeals: mealCount,
        },
      }),
    ];

    if (!currentPlan || currentPlan.id !== plan.id) {
      operations.unshift(
        this.prisma.dietPlan.updateMany({
          where: { userId },
          data: { isSelected: false, selectedAt: null },
        }),
        this.prisma.dietPlan.update({
          where: { id: plan.id },
          data: { isSelected: true, selectedAt: new Date() },
        }),
      );
    }

    if (isSwitch) {
      operations.push(
        this.prisma.userProfile.update({
          where: { userId },
          data: { dietSwitchCount: nextSwitchCount },
        }),
      );
    }

    if (penaltyApplied > 0) {
      operations.push(
        this.prisma.user.update({
          where: { id: userId },
          data: {
            scoreBalanceAdjustment: {
              decrement: penaltyApplied,
            },
          },
        }),
      );
    }

    await this.prisma.$transaction(operations);

    return {
      selected: true,
      penaltyApplied,
      dietSwitchCount: nextSwitchCount,
      freeChangesRemaining: Math.max(FREE_DIET_SWITCHES - nextSwitchCount, 0),
      penaltyStartsAfter: FREE_DIET_SWITCHES,
      penaltyPoints: DIET_SWITCH_PENALTY_POINTS,
      plan: this.serializePlan({
        ...plan,
        isSelected: true,
      }),
    };
  }

  private async ensurePlans(userId: string, forceRegenerate = false) {
    const [user, mealTemplates] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        include: { profile: true },
      }),
      this.prisma.mealTemplate.findMany({
        where: { userId, isActive: true },
        orderBy: { position: 'asc' },
      }),
    ]);

    if (!user || !user.profile) {
      throw new BadRequestException({
        code: 'ONBOARDING_REQUIRED',
        message: 'Complete o onboarding antes de gerar dietas.',
      });
    }

    if (mealTemplates.length < 3) {
      throw new BadRequestException({
        code: 'MEAL_TEMPLATES_REQUIRED',
        message: 'Configure ao menos 3 refeicoes para gerar as dietas.',
      });
    }

    const latestPlans = await this.prisma.dietPlan.findMany({
      where: { userId },
      include: {
        distributions: {
          include: { mealTemplate: true },
          orderBy: { position: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 3,
    });

    const latestTemplateUpdate = mealTemplates.reduce<Date | null>((latest, template) => {
      if (!latest || template.updatedAt > latest) {
        return template.updatedAt;
      }

      return latest;
    }, null);

    const shouldReuse =
      !forceRegenerate &&
      latestPlans.length === 3 &&
      latestPlans.every((plan) => plan.distributions.length === mealTemplates.length) &&
      latestPlans.every(
        (plan) =>
          plan.createdAt >= user.profile!.updatedAt &&
          (!latestTemplateUpdate || plan.createdAt >= latestTemplateUpdate),
      );

    if (shouldReuse) {
      return latestPlans.sort((a, b) => this.orderStrategy(a.strategy) - this.orderStrategy(b.strategy));
    }

    await this.prisma.dietPlanDistribution.deleteMany({
      where: {
        dietPlan: {
          userId,
        },
      },
    });

    await this.prisma.dietPlan.deleteMany({
      where: { userId },
    });

    const strategies: DietStrategy[] = [
      DietStrategy.CONSERVATIVE,
      DietStrategy.MODERATE,
      DietStrategy.AGGRESSIVE,
    ];

    const selectedCurrent = latestPlans.find((plan) => plan.isSelected)?.strategy ?? null;

    const createdPlans = await Promise.all(
      strategies.map(async (strategy) => {
        const targets = calculateDietTargets({
          goal: user.profile!.goal,
          strategy,
          weightKg: user.profile!.currentWeightKg,
          heightCm: user.profile!.heightCm,
          age: user.profile!.age,
          gender: user.profile!.gender,
          activityLevel: user.profile!.activityLevel,
        });

        const distribution = buildMealDistribution(mealTemplates, {
          calories: targets.targetCalories,
          protein: targets.protein,
          carbs: targets.carbs,
          fat: targets.fat,
        });

        return this.prisma.dietPlan.create({
          data: {
            userId,
            strategy,
            goal: user.profile!.goal,
            estimatedBmr: targets.bmr,
            estimatedTdee: targets.tdee,
            targetCalories: targets.targetCalories,
            targetProteinGrams: targets.protein,
            targetCarbsGrams: targets.carbs,
            targetFatGrams: targets.fat,
            adjustmentPercent: targets.adjustmentPercent,
            description: targets.description,
            isSelected: selectedCurrent === strategy,
            selectedAt: selectedCurrent === strategy ? new Date() : null,
            distributions: {
              create: distribution.map((item) => ({
                mealTemplateId: item.mealTemplateId,
                position: item.position,
                calories: item.calories,
                proteinGrams: item.protein,
                carbsGrams: item.carbs,
                fatGrams: item.fats,
              })),
            },
          },
          include: {
            distributions: {
              include: { mealTemplate: true },
              orderBy: { position: 'asc' },
            },
          },
        });
      }),
    );

    return createdPlans.sort((a, b) => this.orderStrategy(a.strategy) - this.orderStrategy(b.strategy));
  }

  private serializePlan(
    plan: Prisma.DietPlanGetPayload<{
      include: {
        distributions: {
          include: { mealTemplate: true };
        };
      };
    }>,
  ) {
    return {
      id: plan.id,
      title: dietStrategyTitle[plan.strategy],
      strategy: dietStrategyToApi[plan.strategy],
      type: dietStrategyToApi[plan.strategy],
      goal: goalToApi[plan.goal],
      targetCalories: plan.targetCalories,
      dailyCalories: plan.targetCalories,
      macros: {
        protein: plan.targetProteinGrams,
        carbs: plan.targetCarbsGrams,
        fats: plan.targetFatGrams,
        calories: plan.targetCalories,
      },
      description: plan.description,
      strategyDescription: plan.description,
      isSelected: plan.isSelected,
      estimatedBmr: plan.estimatedBmr,
      estimatedTdee: plan.estimatedTdee,
      adjustmentPercent: plan.adjustmentPercent,
      distribution: plan.distributions.map((distribution) => ({
        mealTemplateId: distribution.mealTemplateId,
        mealName: distribution.mealTemplate.name,
        scheduledTime: distribution.mealTemplate.scheduledTime,
        calories: distribution.calories,
        protein: distribution.proteinGrams,
        carbs: distribution.carbsGrams,
        fats: distribution.fatGrams,
      })),
    };
  }

  private buildRecommendation(
    profile: Pick<UserProfile, 'activityLevel' | 'age' | 'goal' | 'restrictions'>,
  ) {
    if (profile.goal === GoalType.MUSCLE_GAIN) {
      if (profile.activityLevel === ActivityLevel.SEDENTARY || profile.activityLevel === ActivityLevel.LIGHT) {
        return {
          strategy: DietStrategy.CONSERVATIVE,
          reason: 'Sua rotina atual pede um ganho de massa mais controlado para facilitar aderencia e consistencia.',
        };
      }

      if (
        profile.activityLevel === ActivityLevel.VERY_ACTIVE &&
        profile.age <= 35 &&
        profile.restrictions.length <= 1
      ) {
        return {
          strategy: DietStrategy.AGGRESSIVE,
          reason: 'Seu objetivo e nivel de atividade permitem uma estrategia mais intensa para acelerar o ganho de massa.',
        };
      }

      return {
        strategy: DietStrategy.MODERATE,
        reason: 'Esse plano equilibra aumento de calorias, performance e facilidade de manter a rotina.',
      };
    }

    if (profile.goal === GoalType.RECOMPOSITION) {
      if (profile.activityLevel === ActivityLevel.SEDENTARY) {
        return {
          strategy: DietStrategy.CONSERVATIVE,
          reason: 'Uma transicao mais suave combina melhor com sua rotina atual e ajuda a manter a dieta por mais tempo.',
        };
      }

      return {
        strategy: DietStrategy.MODERATE,
        reason: 'A recomposicao costuma responder melhor a um plano equilibrado entre resultado e sustentabilidade.',
      };
    }

    if (
      profile.activityLevel === ActivityLevel.SEDENTARY ||
      profile.activityLevel === ActivityLevel.LIGHT ||
      profile.age >= 50 ||
      profile.restrictions.length >= 3
    ) {
      return {
        strategy: DietStrategy.CONSERVATIVE,
        reason: 'Seu perfil pede uma estrategia mais sustentavel, com ajuste calorico gradual e maior facilidade de aderencia.',
      };
    }

    if (
      profile.goal === GoalType.WEIGHT_LOSS &&
      (profile.activityLevel === ActivityLevel.ACTIVE || profile.activityLevel === ActivityLevel.VERY_ACTIVE) &&
      profile.age <= 40 &&
      profile.restrictions.length <= 1
    ) {
      return {
        strategy: DietStrategy.AGGRESSIVE,
        reason: 'Seu objetivo e seu nivel de atividade permitem um plano mais intenso para acelerar a perda de peso.',
      };
    }

    return {
      strategy: DietStrategy.MODERATE,
      reason: 'Esse plano entrega um bom equilibrio entre velocidade de resultado e manutencao da rotina.',
    };
  }

  private orderStrategy(strategy: DietStrategy) {
    if (strategy === DietStrategy.CONSERVATIVE) {
      return 0;
    }

    if (strategy === DietStrategy.MODERATE) {
      return 1;
    }

    return 2;
  }
}
