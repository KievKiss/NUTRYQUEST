import React from 'react';
import { Link } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Progress } from '../../components/ui/progress';
import { Button } from '../../components/ui/button';
import { useApp } from '../../context/AppContext';
import {
  Flame,
  Target,
  TrendingUp,
  Clock,
  Plus,
  ChevronRight,
  Award
} from 'lucide-react';

export function Dashboard() {
  const { dailyProgress, streak, currentDiet, meals } = useApp();

  if (!currentDiet) {
    return (
      <div className="p-8">
        <div className="max-w-xl mx-auto text-center py-16 space-y-4">
          <h1 className="text-3xl">Selecione uma dieta</h1>
          <p className="text-muted-foreground">
            Seu onboarding foi concluido, mas ainda falta escolher um plano alimentar para liberar o painel completo.
          </p>
          <Link to="/diet">
            <Button>Escolher dieta</Button>
          </Link>
        </div>
      </div>
    );
  }

  const effectiveDailyProgress = dailyProgress ?? {
    date: new Date().toISOString(),
    consumedCalories: 0,
    targetCalories: currentDiet.dailyCalories,
    macros: { protein: 0, carbs: 0, fats: 0, calories: 0 },
    targetMacros: currentDiet.macros,
    score: 0,
    mealsCompleted: meals.filter((meal) => meal.foods.length > 0).length,
    totalMeals: meals.length || currentDiet.distribution?.length || 0,
  };

  const caloriesPercent = Math.round(
    (effectiveDailyProgress.consumedCalories / Math.max(effectiveDailyProgress.targetCalories, 1)) * 100
  );
  const proteinPercent = Math.round(
    (effectiveDailyProgress.macros.protein / Math.max(effectiveDailyProgress.targetMacros.protein, 1)) * 100
  );
  const carbsPercent = Math.round(
    (effectiveDailyProgress.macros.carbs / Math.max(effectiveDailyProgress.targetMacros.carbs, 1)) * 100
  );
  const fatsPercent = Math.round(
    (effectiveDailyProgress.macros.fats / Math.max(effectiveDailyProgress.targetMacros.fats, 1)) * 100
  );

  const caloriesRemaining = Math.max(
    0,
    effectiveDailyProgress.targetCalories - effectiveDailyProgress.consumedCalories
  );

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl mb-1">Dashboard</h1>
        <p className="text-muted-foreground">
          Resumo do seu progresso de hoje
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Calorias</p>
                <p className="text-2xl mt-1">
                  {effectiveDailyProgress.consumedCalories}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  de {effectiveDailyProgress.targetCalories} kcal
                </p>
              </div>
              <Target className="size-8 text-muted-foreground" />
            </div>
            <Progress value={Math.min(caloriesPercent, 100)} className="mt-4" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Score do Dia</p>
                <p className="text-2xl mt-1">{effectiveDailyProgress.score}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  de 100 pontos
                </p>
              </div>
              <Award className="size-8 text-muted-foreground" />
            </div>
            <Progress value={effectiveDailyProgress.score} className="mt-4" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Streak</p>
                <p className="text-2xl mt-1">{streak.current}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  dias consecutivos
                </p>
              </div>
              <Flame className="size-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Refeições</p>
                <p className="text-2xl mt-1">
                  {effectiveDailyProgress.mealsCompleted}/{effectiveDailyProgress.totalMeals}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  registradas
                </p>
              </div>
              <Clock className="size-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-3 gap-6">
        {/* Macros */}
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle>Macronutrientes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm">Proteína</span>
                <span className="text-sm text-muted-foreground">
                  {effectiveDailyProgress.macros.protein}g / {effectiveDailyProgress.targetMacros.protein}g
                </span>
              </div>
              <Progress value={Math.min(proteinPercent, 100)} />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm">Carboidratos</span>
                <span className="text-sm text-muted-foreground">
                  {effectiveDailyProgress.macros.carbs}g / {effectiveDailyProgress.targetMacros.carbs}g
                </span>
              </div>
              <Progress value={Math.min(carbsPercent, 100)} />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm">Gorduras</span>
                <span className="text-sm text-muted-foreground">
                  {effectiveDailyProgress.macros.fats}g / {effectiveDailyProgress.targetMacros.fats}g
                </span>
              </div>
              <Progress value={Math.min(fatsPercent, 100)} />
            </div>
          </CardContent>
        </Card>

        {/* Calorias Restantes */}
        <Card>
          <CardHeader>
            <CardTitle>Calorias Restantes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <div className="text-5xl mb-2">{caloriesRemaining}</div>
              <p className="text-sm text-muted-foreground">kcal disponíveis</p>
            </div>
            <Link to="/meals">
              <Button className="w-full">
                <Plus className="size-4 mr-2" />
                Registrar Refeição
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="hover:border-primary transition-colors cursor-pointer">
          <Link to="/meals">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="mb-1">Próxima Refeição</h4>
                  <p className="text-sm text-muted-foreground">
                    Registre sua próxima refeição
                  </p>
                </div>
                <ChevronRight className="size-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:border-primary transition-colors cursor-pointer">
          <Link to="/progress">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="mb-1">Ver Progresso</h4>
                  <p className="text-sm text-muted-foreground">
                    Acompanhe sua evolução
                  </p>
                </div>
                <TrendingUp className="size-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Link>
        </Card>

        <Card className="hover:border-primary transition-colors cursor-pointer">
          <Link to="/diet">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="mb-1">Ajustar Dieta</h4>
                  <p className="text-sm text-muted-foreground">
                    Modifique seu plano alimentar
                  </p>
                </div>
                <ChevronRight className="size-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Link>
        </Card>
      </div>
    </div>
  );
}
