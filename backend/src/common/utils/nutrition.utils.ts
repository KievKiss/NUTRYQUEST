import { ActivityLevel, DietStrategy, Gender, GoalType, MealTemplate } from '@prisma/client';

const activityMultipliers: Record<ActivityLevel, number> = {
  SEDENTARY: 1.2,
  LIGHT: 1.375,
  MODERATE: 1.55,
  ACTIVE: 1.725,
  VERY_ACTIVE: 1.9,
};

const goalProteinPerKg: Record<GoalType, number> = {
  WEIGHT_LOSS: 2.2,
  MUSCLE_GAIN: 2.0,
  DEFINITION: 2.4,
  RECOMPOSITION: 2.2,
};

const goalAdjustment: Record<GoalType, Record<DietStrategy, number>> = {
  WEIGHT_LOSS: {
    CONSERVATIVE: -0.1,
    MODERATE: -0.18,
    AGGRESSIVE: -0.25,
  },
  DEFINITION: {
    CONSERVATIVE: -0.08,
    MODERATE: -0.15,
    AGGRESSIVE: -0.2,
  },
  MUSCLE_GAIN: {
    CONSERVATIVE: 0.05,
    MODERATE: 0.1,
    AGGRESSIVE: 0.15,
  },
  RECOMPOSITION: {
    CONSERVATIVE: -0.05,
    MODERATE: 0,
    AGGRESSIVE: 0.05,
  },
};

const dietDescriptions: Record<GoalType, Record<DietStrategy, string>> = {
  WEIGHT_LOSS: {
    CONSERVATIVE: 'Deficit leve para reduzir gordura com alta sustentabilidade.',
    MODERATE: 'Deficit moderado com boa aderencia e progresso consistente.',
    AGGRESSIVE: 'Deficit elevado para acelerar perda de peso no curto prazo.',
  },
  DEFINITION: {
    CONSERVATIVE: 'Deficit leve para preservar massa magra e melhorar definicao.',
    MODERATE: 'Deficit moderado equilibrando definicao e performance.',
    AGGRESSIVE: 'Deficit mais forte para secar com maior disciplina nutricional.',
  },
  MUSCLE_GAIN: {
    CONSERVATIVE: 'Superavit leve para ganho limpo e menor acumulacao de gordura.',
    MODERATE: 'Superavit controlado para acelerar hipertrofia com boa tolerancia.',
    AGGRESSIVE: 'Superavit maior para priorizar ganho de massa.',
  },
  RECOMPOSITION: {
    CONSERVATIVE: 'Leve deficit para recompor com foco em sensibilidade energetica.',
    MODERATE: 'Manutencao calorica para trocar gordura por massa magra.',
    AGGRESSIVE: 'Leve superavit para estimular performance e recomposicao.',
  },
};

const distributionWeights: Record<number, number[]> = {
  3: [0.3, 0.4, 0.3],
  4: [0.25, 0.35, 0.15, 0.25],
  5: [0.2, 0.28, 0.12, 0.15, 0.25],
  6: [0.16, 0.22, 0.1, 0.12, 0.16, 0.24],
};

export function calculateBmr(weightKg: number, heightCm: number, age: number, gender: Gender) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;

  if (gender === 'MALE') {
    return Math.round(base + 5);
  }

  if (gender === 'FEMALE') {
    return Math.round(base - 161);
  }

  return Math.round(base - 78);
}

export function calculateTdee(bmr: number, activityLevel: ActivityLevel) {
  return Math.round(bmr * activityMultipliers[activityLevel]);
}

export function calculateDietTargets(input: {
  goal: GoalType;
  strategy: DietStrategy;
  weightKg: number;
  heightCm: number;
  age: number;
  gender: Gender;
  activityLevel: ActivityLevel;
}) {
  const bmr = calculateBmr(input.weightKg, input.heightCm, input.age, input.gender);
  const tdee = calculateTdee(bmr, input.activityLevel);
  const adjustmentPercent = goalAdjustment[input.goal][input.strategy];
  const targetCalories = Math.round(tdee * (1 + adjustmentPercent));
  const protein = Math.round(input.weightKg * goalProteinPerKg[input.goal]);
  const fat = Math.max(Math.round(input.weightKg * 0.8), Math.round((targetCalories * 0.25) / 9));
  const remainingCalories = targetCalories - protein * 4 - fat * 9;
  const carbs = Math.max(0, Math.round(remainingCalories / 4));

  return {
    bmr,
    tdee,
    targetCalories,
    protein,
    carbs,
    fat,
    adjustmentPercent,
    description: dietDescriptions[input.goal][input.strategy],
  };
}

export function buildMealDistribution(
  mealTemplates: Pick<MealTemplate, 'id' | 'name' | 'scheduledTime' | 'position'>[],
  targets: { calories: number; protein: number; carbs: number; fat: number },
) {
  const count = mealTemplates.length;
  const weights = distributionWeights[count] ?? Array.from({ length: count }, () => 1 / count);

  return mealTemplates
    .sort((a, b) => a.position - b.position)
    .map((meal, index) => {
      const weight = weights[index] ?? weights[weights.length - 1] ?? 0;

      return {
        mealTemplateId: meal.id,
        mealName: meal.name,
        scheduledTime: meal.scheduledTime,
        position: meal.position,
        calories: Math.round(targets.calories * weight),
        protein: Math.round(targets.protein * weight),
        carbs: Math.round(targets.carbs * weight),
        fats: Math.round(targets.fat * weight),
      };
    });
}

export function calculateDailyScore(input: {
  consumedCalories: number;
  targetCalories: number;
  consumedProtein: number;
  targetProtein: number;
  consumedCarbs: number;
  targetCarbs: number;
  consumedFat: number;
  targetFat: number;
  mealsCompleted: number;
  totalMeals: number;
}) {
  const caloriesScore = calculateAccuracyScore(input.consumedCalories, input.targetCalories, 40);
  const proteinScore = calculateAccuracyScore(input.consumedProtein, input.targetProtein, 25);
  const carbsScore = calculateAccuracyScore(input.consumedCarbs, input.targetCarbs, 15);
  const fatsScore = calculateAccuracyScore(input.consumedFat, input.targetFat, 10);
  const completionScore =
    input.totalMeals > 0 ? Math.round((input.mealsCompleted / input.totalMeals) * 10) : 0;

  const total = caloriesScore + proteinScore + carbsScore + fatsScore + completionScore;

  return {
    score: Math.min(100, total),
    breakdown: {
      caloriesScore,
      proteinScore,
      carbsScore,
      fatsScore,
      completionScore,
    },
  };
}

function calculateAccuracyScore(actual: number, target: number, maxScore: number) {
  if (target <= 0) {
    return 0;
  }

  const deviation = Math.abs(actual - target) / target;
  const score = maxScore * Math.max(0, 1 - deviation);
  return Math.round(score);
}

export function getLevelFromTotalScore(totalScore: number) {
  return Math.floor(Math.max(totalScore, 0) / 500) + 1;
}
