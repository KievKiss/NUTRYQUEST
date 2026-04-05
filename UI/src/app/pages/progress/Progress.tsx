/*
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { useApp } from '../../context/AppContext';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Calendar } from 'lucide-react';

// Mock data for charts
const weeklyData = [
  { day: 'Seg', calories: 1850, target: 2000, protein: 145, carbs: 180, fats: 55, score: 92 },
  { day: 'Ter', calories: 1920, target: 2000, protein: 152, carbs: 175, fats: 58, score: 95 },
  { day: 'Qua', calories: 2050, target: 2000, protein: 148, carbs: 195, fats: 62, score: 88 },
  { day: 'Qui', calories: 1880, target: 2000, protein: 155, carbs: 170, fats: 54, score: 94 },
  { day: 'Sex', calories: 1950, target: 2000, protein: 150, carbs: 182, fats: 57, score: 93 },
  { day: 'Sáb', calories: 2100, target: 2000, protein: 145, carbs: 205, fats: 65, score: 85 },
  { day: 'Dom', calories: 1900, target: 2000, protein: 158, carbs: 175, fats: 55, score: 96 }
];

const monthlyData = [
  { week: 'Sem 1', avgCalories: 1900, avgScore: 92, weight: 75.5 },
  { week: 'Sem 2', avgCalories: 1920, avgScore: 90, weight: 75.2 },
  { week: 'Sem 3', avgCalories: 1950, avgScore: 88, weight: 74.8 },
  { week: 'Sem 4', avgCalories: 1880, avgScore: 94, weight: 74.5 }
];

export function Progress() {
  const { dailyProgress, currentDiet } = useApp();
  const [view, setView] = useState<'daily' | 'weekly'>('weekly');

  if (!dailyProgress || !currentDiet) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  const avgWeeklyCalories = Math.round(
    weeklyData.reduce((acc, day) => acc + day.calories, 0) / weeklyData.length
  );
  const avgWeeklyScore = Math.round(
    weeklyData.reduce((acc, day) => acc + day.score, 0) / weeklyData.length
  );
  const weeklyAdherence = Math.round(
    (weeklyData.filter((day) => day.score >= 80).length / weeklyData.length) * 100
  );

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Progresso</h1>
        <p className="text-muted-foreground">
          Acompanhe sua evolução ao longo do tempo
        </p>
      </div>

      {/* Summary Cards * /}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Média Semanal</p>
                <p className="text-2xl mt-1">{avgWeeklyCalories}</p>
                <p className="text-xs text-muted-foreground mt-1">kcal/dia</p>
              </div>
              <div className="text-green-600">
                <TrendingDown className="size-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Score Médio</p>
                <p className="text-2xl mt-1">{avgWeeklyScore}</p>
                <p className="text-xs text-muted-foreground mt-1">pontos</p>
              </div>
              <div className="text-green-600">
                <TrendingUp className="size-6" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Aderência</p>
              <p className="text-2xl mt-1">{weeklyAdherence}%</p>
              <p className="text-xs text-muted-foreground mt-1">
                dias com score {'>'} 80
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Peso Atual</p>
              <p className="text-2xl mt-1">74.5 kg</p>
              <p className="text-xs text-green-600 mt-1">-1.0 kg no mês</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts * /}
      <Tabs value={view} onValueChange={(v) => setView(v as 'daily' | 'weekly')}>
        <TabsList>
          <TabsTrigger value="weekly">Visão Semanal</TabsTrigger>
          <TabsTrigger value="daily">Visão Diária</TabsTrigger>
        </TabsList>

        <TabsContent value="weekly" className="space-y-6 mt-6">
          {/* Calories Chart * /}
          <Card>
            <CardHeader>
              <CardTitle>Calorias - Últimos 7 Dias</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="calories"
                    stroke="#2563eb"
                    strokeWidth={2}
                    name="Consumidas"
                  />
                  <Line
                    type="monotone"
                    dataKey="target"
                    stroke="#94a3b8"
                    strokeDasharray="5 5"
                    name="Meta"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Macros Chart * /}
          <Card>
            <CardHeader>
              <CardTitle>Macronutrientes - Últimos 7 Dias</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="protein" fill="#f97316" name="Proteína (g)" />
                  <Bar dataKey="carbs" fill="#3b82f6" name="Carboidratos (g)" />
                  <Bar dataKey="fats" fill="#eab308" name="Gorduras (g)" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Score Chart * /}
          <Card>
            <CardHeader>
              <CardTitle>Score Diário - Últimos 7 Dias</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#10b981"
                    strokeWidth={2}
                    name="Score"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="daily" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Progresso de Hoje</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="size-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {new Date().toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </span>
                </div>
                <div className="text-2xl">Score: {dailyProgress.score}</div>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-4 bg-accent rounded-lg">
                  <div>
                    <div className="text-sm text-muted-foreground">Calorias</div>
                    <div className="text-lg">
                      {dailyProgress.consumedCalories} / {dailyProgress.targetCalories} kcal
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl">
                      {Math.round(
                        (dailyProgress.consumedCalories / dailyProgress.targetCalories) * 100
                      )}
                      %
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-accent rounded-lg">
                  <div>
                    <div className="text-sm text-muted-foreground">Proteína</div>
                    <div className="text-lg">
                      {dailyProgress.macros.protein} / {dailyProgress.targetMacros.protein}g
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl">
                      {Math.round(
                        (dailyProgress.macros.protein / dailyProgress.targetMacros.protein) * 100
                      )}
                      %
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-accent rounded-lg">
                  <div>
                    <div className="text-sm text-muted-foreground">Carboidratos</div>
                    <div className="text-lg">
                      {dailyProgress.macros.carbs} / {dailyProgress.targetMacros.carbs}g
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl">
                      {Math.round(
                        (dailyProgress.macros.carbs / dailyProgress.targetMacros.carbs) * 100
                      )}
                      %
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center p-4 bg-accent rounded-lg">
                  <div>
                    <div className="text-sm text-muted-foreground">Gorduras</div>
                    <div className="text-lg">
                      {dailyProgress.macros.fats} / {dailyProgress.targetMacros.fats}g
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl">
                      {Math.round(
                        (dailyProgress.macros.fats / dailyProgress.targetMacros.fats) * 100
                      )}
                      %
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Monthly Evolution * /}
          <Card>
            <CardHeader>
              <CardTitle>Evolução Mensal</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="avgScore"
                    stroke="#10b981"
                    strokeWidth={2}
                    name="Score Médio"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="weight"
                    stroke="#f97316"
                    strokeWidth={2}
                    name="Peso (kg)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
*/

import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { useApp } from '../../context/AppContext';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, TrendingDown, Calendar, Scale } from 'lucide-react';
import { api } from '../../lib/api';
import { toast } from 'sonner';

export function Progress() {
  const { dailyProgress, currentDiet, meals, userProfile, refreshAppData } = useApp();
  const [view, setView] = useState<'daily' | 'weekly'>('weekly');
  const [weeklyData, setWeeklyData] = useState<
    Array<{ day: string; calories: number; target: number; protein: number; carbs: number; fats: number; score: number }>
  >([]);
  const [monthlyData, setMonthlyData] = useState<Array<{ week: string; avgCalories: number; avgScore: number; weight: number | null }>>([]);
  const [weightLogs, setWeightLogs] = useState<Array<{ id: string; date: string; weightKg: number }>>([]);
  const [weightInput, setWeightInput] = useState(userProfile?.weight || 0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingWeight, setIsSavingWeight] = useState(false);

  useEffect(() => {
    setWeightInput(userProfile?.weight || 0);
  }, [userProfile]);

  useEffect(() => {
    const loadProgress = async () => {
      setIsLoading(true);

      try {
        const [weekly, monthly, weights] = await Promise.all([
          api.progress.weekly(),
          api.progress.monthly(),
          api.progress.weightLogs(),
        ]);

        setWeeklyData(
          weekly.map((entry) => ({
            day: new Date(`${entry.date}T00:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }),
            calories: entry.calories,
            target: entry.target,
            protein: entry.protein,
            carbs: entry.carbs,
            fats: entry.fats,
            score: entry.score,
          })),
        );
        setMonthlyData(monthly);
        setWeightLogs(weights);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Nao foi possivel carregar o progresso.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadProgress();
  }, []);

  const effectiveDailyProgress = useMemo(() => {
    if (dailyProgress) {
      return dailyProgress;
    }

    if (!currentDiet) {
      return null;
    }

    return {
      date: new Date().toISOString(),
      consumedCalories: 0,
      targetCalories: currentDiet.dailyCalories,
      macros: { protein: 0, carbs: 0, fats: 0, calories: 0 },
      targetMacros: currentDiet.macros,
      score: 0,
      mealsCompleted: meals.filter((meal) => meal.foods.length > 0).length,
      totalMeals: meals.length || currentDiet.distribution?.length || 0,
      adherencePercentage: 0,
    };
  }, [currentDiet, dailyProgress, meals]);

  if (!currentDiet || !effectiveDailyProgress) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Escolha uma dieta para liberar o painel de progresso.</p>
        </div>
      </div>
    );
  }

  const avgWeeklyCalories =
    weeklyData.length > 0
      ? Math.round(weeklyData.reduce((accumulator, day) => accumulator + day.calories, 0) / weeklyData.length)
      : 0;
  const avgWeeklyScore =
    weeklyData.length > 0
      ? Math.round(weeklyData.reduce((accumulator, day) => accumulator + day.score, 0) / weeklyData.length)
      : 0;
  const weeklyAdherence =
    weeklyData.length > 0
      ? Math.round((weeklyData.filter((day) => day.score >= 70).length / weeklyData.length) * 100)
      : 0;
  const latestWeight = weightLogs[0]?.weightKg ?? userProfile?.weight ?? null;

  const handleAddWeight = async () => {
    if (!weightInput || weightInput <= 0) {
      toast.error('Informe um peso valido.');
      return;
    }

    setIsSavingWeight(true);

    try {
      await api.progress.addWeightLog({ weightKg: weightInput });
      await refreshAppData();
      const updatedWeightLogs = await api.progress.weightLogs();
      setWeightLogs(updatedWeightLogs);
      toast.success('Peso registrado com sucesso.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel registrar o peso.');
    } finally {
      setIsSavingWeight(false);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Progresso</h1>
        <p className="text-muted-foreground">Acompanhe sua evolucao com dados reais da API.</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Media semanal</p>
                <p className="text-2xl mt-1">{avgWeeklyCalories}</p>
                <p className="text-xs text-muted-foreground mt-1">kcal/dia</p>
              </div>
              <TrendingDown className="size-6 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Score medio</p>
                <p className="text-2xl mt-1">{avgWeeklyScore}</p>
                <p className="text-xs text-muted-foreground mt-1">pontos</p>
              </div>
              <TrendingUp className="size-6 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Aderencia</p>
              <p className="text-2xl mt-1">{weeklyAdherence}%</p>
              <p className="text-xs text-muted-foreground mt-1">dias com score acima de 70</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div>
              <p className="text-sm text-muted-foreground">Peso atual</p>
              <p className="text-2xl mt-1">{latestWeight ? `${latestWeight} kg` : '--'}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {weightLogs.length > 0 ? `${weightLogs.length} registros` : 'sem historico ainda'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Registrar peso</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-3 items-end">
          <div className="space-y-2 flex-1">
            <LabelPlaceholder />
            <Input
              type="number"
              step="0.1"
              value={weightInput}
              onChange={(event) => setWeightInput(Number(event.target.value) || 0)}
            />
          </div>
          <Button onClick={handleAddWeight} disabled={isSavingWeight}>
            <Scale className="size-4 mr-2" />
            {isSavingWeight ? 'Salvando...' : 'Salvar peso'}
          </Button>
        </CardContent>
      </Card>

      <Tabs value={view} onValueChange={(value) => setView(value as 'daily' | 'weekly')}>
        <TabsList>
          <TabsTrigger value="weekly">Visao semanal</TabsTrigger>
          <TabsTrigger value="daily">Visao diaria</TabsTrigger>
        </TabsList>

        <TabsContent value="weekly" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Calorias - ultimos 7 dias</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="calories" stroke="#2563eb" strokeWidth={2} name="Consumidas" />
                  <Line type="monotone" dataKey="target" stroke="#94a3b8" strokeDasharray="5 5" name="Meta" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Macronutrientes - ultimos 7 dias</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="protein" fill="#f97316" name="Proteina (g)" />
                  <Bar dataKey="carbs" fill="#3b82f6" name="Carboidratos (g)" />
                  <Bar dataKey="fats" fill="#eab308" name="Gorduras (g)" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Evolucao mensal</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={monthlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="avgScore" stroke="#10b981" strokeWidth={2} name="Score medio" />
                  <Line yAxisId="right" type="monotone" dataKey="weight" stroke="#f97316" strokeWidth={2} name="Peso (kg)" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="daily" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Progresso de hoje</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="size-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {new Date().toLocaleDateString('pt-BR', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </span>
                </div>
                <div className="text-2xl">Score: {effectiveDailyProgress.score}</div>
              </div>

              <DailyMetric
                label="Calorias"
                current={`${effectiveDailyProgress.consumedCalories} / ${effectiveDailyProgress.targetCalories} kcal`}
                percent={Math.round((effectiveDailyProgress.consumedCalories / Math.max(effectiveDailyProgress.targetCalories, 1)) * 100)}
              />
              <DailyMetric
                label="Proteina"
                current={`${effectiveDailyProgress.macros.protein} / ${effectiveDailyProgress.targetMacros.protein}g`}
                percent={Math.round((effectiveDailyProgress.macros.protein / Math.max(effectiveDailyProgress.targetMacros.protein, 1)) * 100)}
              />
              <DailyMetric
                label="Carboidratos"
                current={`${effectiveDailyProgress.macros.carbs} / ${effectiveDailyProgress.targetMacros.carbs}g`}
                percent={Math.round((effectiveDailyProgress.macros.carbs / Math.max(effectiveDailyProgress.targetMacros.carbs, 1)) * 100)}
              />
              <DailyMetric
                label="Gorduras"
                current={`${effectiveDailyProgress.macros.fats} / ${effectiveDailyProgress.targetMacros.fats}g`}
                percent={Math.round((effectiveDailyProgress.macros.fats / Math.max(effectiveDailyProgress.targetMacros.fats, 1)) * 100)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Historico de peso</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {isLoading ? (
                <p className="text-sm text-muted-foreground">Carregando historico...</p>
              ) : weightLogs.length > 0 ? (
                weightLogs.map((entry) => (
                  <div key={entry.id} className="flex justify-between items-center p-3 border rounded-lg">
                    <div>{new Date(`${entry.date}T00:00:00`).toLocaleDateString('pt-BR')}</div>
                    <div className="font-medium">{entry.weightKg} kg</div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum registro de peso ainda.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function DailyMetric({ label, current, percent }: { label: string; current: string; percent: number }) {
  return (
    <div className="flex justify-between items-center p-4 bg-accent rounded-lg">
      <div>
        <div className="text-sm text-muted-foreground">{label}</div>
        <div className="text-lg">{current}</div>
      </div>
      <div className="text-right">
        <div className="text-2xl">{Number.isFinite(percent) ? percent : 0}%</div>
      </div>
    </div>
  );
}

function LabelPlaceholder() {
  return <div className="text-sm text-muted-foreground">Peso atual (kg)</div>;
}
