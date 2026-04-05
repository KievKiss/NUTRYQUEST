// Core Types for NutryQuest

export type Goal = 'weight_loss' | 'muscle_gain' | 'definition' | 'recomposition';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type DietType = 'conservative' | 'moderate' | 'aggressive';
export type Gender = 'male' | 'female' | 'other';

export interface User {
  id: string;
  name: string;
  nickname?: string | null;
  email: string;
  avatar?: string | null;
  friendCode?: string;
}

export interface UserProfile extends User {
  age: number;
  gender: Gender;
  weight: number;
  height: number;
  goal: Goal;
  activityLevel: ActivityLevel;
  restrictions: string[];
  preferences: string[];
}

export interface Macros {
  protein: number;
  carbs: number;
  fats: number;
  calories: number;
}

export interface Diet {
  id?: string;
  type: DietType;
  title?: string;
  dailyCalories: number;
  macros: Macros;
  description: string;
  strategy: string;
  isSelected?: boolean;
  distribution?: Array<{
    mealTemplateId: string;
    mealName: string;
    scheduledTime: string;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  }>;
}

export interface Meal {
  id: string;
  mealLogId?: string | null;
  name: string;
  scheduledTime: string;
  foods: FoodEntry[];
  isFavorite?: boolean;
}

export interface FoodEntry {
  id: string;
  mealLogId?: string | null;
  foodId?: string | null;
  externalFoodId?: string | null;
  name: string;
  quantity: number;
  unit: string;
  macros: Macros;
}

export interface Food {
  id: string;
  externalId?: string | null;
  source?: string;
  name: string;
  description?: string | null;
  brand?: string;
  image?: string | null;
  aliases?: string[];
  servingSize: number;
  servingUnit: string;
  portions?: Array<{
    id: string;
    description: string;
    gramWeight: number;
  }>;
  macros: Macros;
}

export interface DailyProgress {
  date: string;
  consumedCalories: number;
  targetCalories: number;
  macros: Macros;
  targetMacros: Macros;
  score: number;
  mealsCompleted: number;
  totalMeals: number;
  adherencePercentage?: number;
  mealBreakdown?: Array<{
    mealLogId: string;
    mealTemplateId?: string | null;
    mealName: string;
    totalCalories: number;
    totalProteinGrams: number;
    totalCarbsGrams: number;
    totalFatGrams: number;
    itemCount: number;
  }>;
}

export interface Streak {
  current: number;
  best: number;
  lastUpdate: string | null;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: string;
  points?: number;
}

export interface Friend {
  id: string;
  name: string;
  nickname?: string | null;
  friendCode?: string;
  avatar?: string | null;
  score: number;
  streak: number;
  status: 'accepted' | 'pending_sent' | 'pending_received';
}

export interface RankingEntry {
  rank: number;
  user: {
    id: string;
    name: string;
    nickname?: string | null;
    avatar?: string | null;
  };
  score: number;
  streak: number;
}

export interface FriendRequest {
  id: string;
  user: {
    id: string;
    name: string;
    nickname?: string | null;
    friendCode?: string;
    avatar?: string | null;
    score?: number;
    streak?: number;
  };
  status: 'pending_sent' | 'pending_received';
  createdAt: string;
}

export interface FriendSuggestion {
  id: string;
  name: string;
  nickname?: string | null;
  friendCode: string;
  avatar?: string | null;
  score: number;
  streak: number;
}

export interface WeightLog {
  id: string;
  date: string;
  weightKg: number;
  notes?: string | null;
}

export interface OnboardingData {
  personalInfo?: {
    name: string;
    email: string;
  };
  physicalData?: {
    age: number;
    gender: Gender;
    weight: number;
    height: number;
  };
  goal?: Goal;
  activityLevel?: ActivityLevel;
  preferences?: string[];
  restrictions?: string[];
  meals?: Array<{
    name: string;
    time: string;
  }>;
}
