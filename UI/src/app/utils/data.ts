// Data utilities and realistic sample data for NutryQuest

import { Food, Achievement } from '../types';

// Comprehensive food database with real nutritional values
export const FOODS_DATABASE: Food[] = [
  // Proteins
  {
    id: 'chicken-breast',
    name: 'Peito de Frango Grelhado',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 31, carbs: 0, fats: 3.6, calories: 165 }
  },
  {
    id: 'eggs',
    name: 'Ovo Inteiro Cozido',
    servingSize: 50,
    servingUnit: 'g',
    macros: { protein: 6.3, carbs: 0.6, fats: 5.3, calories: 78 }
  },
  {
    id: 'salmon',
    name: 'Salmão Grelhado',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 25, carbs: 0, fats: 13, calories: 231 }
  },
  {
    id: 'greek-yogurt',
    name: 'Iogurte Grego Natural',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 10, carbs: 3.6, fats: 0.4, calories: 59 }
  },
  {
    id: 'whey-protein',
    name: 'Whey Protein Isolado',
    servingSize: 30,
    servingUnit: 'g',
    macros: { protein: 24, carbs: 1, fats: 0.5, calories: 110 }
  },

  // Carbs
  {
    id: 'sweet-potato',
    name: 'Batata Doce Cozida',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 2, carbs: 20, fats: 0.1, calories: 86 }
  },
  {
    id: 'brown-rice',
    name: 'Arroz Integral Cozido',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 2.6, carbs: 23, fats: 0.9, calories: 111 }
  },
  {
    id: 'oats',
    name: 'Aveia em Flocos',
    servingSize: 50,
    servingUnit: 'g',
    macros: { protein: 6.5, carbs: 33, fats: 3.5, calories: 194 }
  },
  {
    id: 'banana',
    name: 'Banana',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 1.1, carbs: 23, fats: 0.3, calories: 89 }
  },
  {
    id: 'whole-bread',
    name: 'Pão Integral',
    servingSize: 50,
    servingUnit: 'g',
    macros: { protein: 4, carbs: 22, fats: 2, calories: 120 }
  },

  // Healthy Fats
  {
    id: 'avocado',
    name: 'Abacate',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 2, carbs: 8.5, fats: 14.7, calories: 160 }
  },
  {
    id: 'almonds',
    name: 'Amêndoas',
    servingSize: 30,
    servingUnit: 'g',
    macros: { protein: 6, carbs: 6, fats: 14, calories: 170 }
  },
  {
    id: 'peanut-butter',
    name: 'Pasta de Amendoim Integral',
    servingSize: 20,
    servingUnit: 'g',
    macros: { protein: 5, carbs: 4, fats: 10, calories: 130 }
  },
  {
    id: 'olive-oil',
    name: 'Azeite de Oliva',
    servingSize: 10,
    servingUnit: 'ml',
    macros: { protein: 0, carbs: 0, fats: 10, calories: 90 }
  },

  // Vegetables
  {
    id: 'broccoli',
    name: 'Brócolis Cozido',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 2.8, carbs: 7, fats: 0.4, calories: 35 }
  },
  {
    id: 'spinach',
    name: 'Espinafre',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 2.9, carbs: 3.6, fats: 0.4, calories: 23 }
  },
  {
    id: 'tomato',
    name: 'Tomate',
    servingSize: 100,
    servingUnit: 'g',
    macros: { protein: 0.9, carbs: 3.9, fats: 0.2, calories: 18 }
  },
  {
    id: 'lettuce',
    name: 'Alface',
    servingSize: 50,
    servingUnit: 'g',
    macros: { protein: 0.7, carbs: 1.4, fats: 0.1, calories: 7 }
  }
];

// Achievement system
export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-meal',
    name: 'Primeira Refeição',
    description: 'Complete seu primeiro registro de refeição',
    icon: '🍽️'
  },
  {
    id: 'week-streak',
    name: 'Uma Semana Forte',
    description: 'Mantenha 7 dias consecutivos de registros',
    icon: '🔥'
  },
  {
    id: 'perfect-day',
    name: 'Dia Perfeito',
    description: 'Atinja 100% das suas metas em um dia',
    icon: '⭐'
  },
  {
    id: 'month-warrior',
    name: 'Guerreiro do Mês',
    description: 'Complete 30 dias de streak',
    icon: '🏆'
  },
  {
    id: 'protein-master',
    name: 'Mestre das Proteínas',
    description: 'Atinja sua meta de proteína por 7 dias seguidos',
    icon: '💪'
  },
  {
    id: 'early-bird',
    name: 'Madrugador',
    description: 'Registre seu café da manhã antes das 8h por 5 dias',
    icon: '🌅'
  },
  {
    id: 'social-butterfly',
    name: 'Borboleta Social',
    description: 'Adicione 5 amigos',
    icon: '🦋'
  },
  {
    id: 'top-10',
    name: 'Top 10',
    description: 'Entre no top 10 do ranking',
    icon: '🥇'
  }
];

// Goal descriptions
export const GOAL_INFO = {
  weight_loss: {
    title: 'Emagrecimento',
    description: 'Perder gordura corporal mantendo massa muscular',
    icon: '⚖️'
  },
  muscle_gain: {
    title: 'Ganho de Massa',
    description: 'Aumentar massa muscular com mínimo de gordura',
    icon: '💪'
  },
  definition: {
    title: 'Definição',
    description: 'Reduzir gordura para definição muscular',
    icon: '✨'
  },
  recomposition: {
    title: 'Recomposição',
    description: 'Ganhar músculo e perder gordura simultaneamente',
    icon: '🎯'
  }
};

// Activity level descriptions
export const ACTIVITY_LEVELS = {
  sedentary: {
    title: 'Sedentário',
    description: 'Pouca ou nenhuma atividade física',
    multiplier: 1.2
  },
  light: {
    title: 'Levemente Ativo',
    description: 'Exercício leve 1-3 dias/semana',
    multiplier: 1.375
  },
  moderate: {
    title: 'Moderadamente Ativo',
    description: 'Exercício moderado 3-5 dias/semana',
    multiplier: 1.55
  },
  active: {
    title: 'Muito Ativo',
    description: 'Exercício intenso 6-7 dias/semana',
    multiplier: 1.725
  },
  very_active: {
    title: 'Extremamente Ativo',
    description: 'Exercício muito intenso, trabalho físico',
    multiplier: 1.9
  }
};

// Calculate BMR (Basal Metabolic Rate) using Mifflin-St Jeor Equation
export function calculateBMR(weight: number, height: number, age: number, gender: 'male' | 'female' | 'other'): number {
  if (gender === 'male') {
    return 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    return 10 * weight + 6.25 * height - 5 * age - 161;
  }
}

// Calculate TDEE (Total Daily Energy Expenditure)
export function calculateTDEE(bmr: number, activityLevel: keyof typeof ACTIVITY_LEVELS): number {
  return bmr * ACTIVITY_LEVELS[activityLevel].multiplier;
}

// Calculate diet macros based on goal
export function calculateDietMacros(tdee: number, weight: number, dietType: 'conservative' | 'moderate' | 'aggressive') {
  const deficits = {
    conservative: 0.85,
    moderate: 0.75,
    aggressive: 0.65
  };

  const dailyCalories = Math.round(tdee * deficits[dietType]);

  // Protein: 2g per kg of body weight
  const protein = weight * 2;
  const proteinCalories = protein * 4;

  // Fats: 25% of total calories
  const fatsCalories = dailyCalories * 0.25;
  const fats = Math.round(fatsCalories / 9);

  // Carbs: remaining calories
  const remainingCalories = dailyCalories - proteinCalories - fatsCalories;
  const carbs = Math.round(remainingCalories / 4);

  return {
    calories: dailyCalories,
    protein: Math.round(protein),
    carbs,
    fats
  };
}

// Score calculation
export function calculateDayScore(consumed: number, target: number, macros: { protein: number; carbs: number; fats: number }, targetMacros: { protein: number; carbs: number; fats: number }): number {
  const calorieAccuracy = Math.max(0, 100 - Math.abs((consumed - target) / target * 100));
  const proteinAccuracy = Math.max(0, 100 - Math.abs((macros.protein - targetMacros.protein) / targetMacros.protein * 100));
  const carbsAccuracy = Math.max(0, 100 - Math.abs((macros.carbs - targetMacros.carbs) / targetMacros.carbs * 100));
  const fatsAccuracy = Math.max(0, 100 - Math.abs((macros.fats - targetMacros.fats) / targetMacros.fats * 100));

  return Math.round((calorieAccuracy * 0.4 + proteinAccuracy * 0.3 + carbsAccuracy * 0.15 + fatsAccuracy * 0.15));
}
