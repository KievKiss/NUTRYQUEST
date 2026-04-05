import { ActivityLevel, DietStrategy, Gender, GoalType } from '@prisma/client';

export const genderFromApi: Record<'male' | 'female' | 'other', Gender> = {
  male: Gender.MALE,
  female: Gender.FEMALE,
  other: Gender.OTHER,
};

export const genderToApi: Record<Gender, 'male' | 'female' | 'other'> = {
  [Gender.MALE]: 'male',
  [Gender.FEMALE]: 'female',
  [Gender.OTHER]: 'other',
};

export const activityLevelFromApi: Record<
  'sedentary' | 'light' | 'moderate' | 'active' | 'very_active',
  ActivityLevel
> = {
  sedentary: ActivityLevel.SEDENTARY,
  light: ActivityLevel.LIGHT,
  moderate: ActivityLevel.MODERATE,
  active: ActivityLevel.ACTIVE,
  very_active: ActivityLevel.VERY_ACTIVE,
};

export const activityLevelToApi: Record<
  ActivityLevel,
  'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'
> = {
  [ActivityLevel.SEDENTARY]: 'sedentary',
  [ActivityLevel.LIGHT]: 'light',
  [ActivityLevel.MODERATE]: 'moderate',
  [ActivityLevel.ACTIVE]: 'active',
  [ActivityLevel.VERY_ACTIVE]: 'very_active',
};

export const goalFromApi: Record<
  'weight_loss' | 'muscle_gain' | 'definition' | 'recomposition',
  GoalType
> = {
  weight_loss: GoalType.WEIGHT_LOSS,
  muscle_gain: GoalType.MUSCLE_GAIN,
  definition: GoalType.DEFINITION,
  recomposition: GoalType.RECOMPOSITION,
};

export const goalToApi: Record<
  GoalType,
  'weight_loss' | 'muscle_gain' | 'definition' | 'recomposition'
> = {
  [GoalType.WEIGHT_LOSS]: 'weight_loss',
  [GoalType.MUSCLE_GAIN]: 'muscle_gain',
  [GoalType.DEFINITION]: 'definition',
  [GoalType.RECOMPOSITION]: 'recomposition',
};

export const dietStrategyFromApi: Record<
  'conservative' | 'moderate' | 'aggressive',
  DietStrategy
> = {
  conservative: DietStrategy.CONSERVATIVE,
  moderate: DietStrategy.MODERATE,
  aggressive: DietStrategy.AGGRESSIVE,
};

export const dietStrategyToApi: Record<
  DietStrategy,
  'conservative' | 'moderate' | 'aggressive'
> = {
  [DietStrategy.CONSERVATIVE]: 'conservative',
  [DietStrategy.MODERATE]: 'moderate',
  [DietStrategy.AGGRESSIVE]: 'aggressive',
};

export const dietStrategyTitle: Record<DietStrategy, string> = {
  [DietStrategy.CONSERVATIVE]: 'Conservadora',
  [DietStrategy.MODERATE]: 'Moderada',
  [DietStrategy.AGGRESSIVE]: 'Agressiva',
};
