/*
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Progress } from '../../components/ui/progress';
import { useApp } from '../../context/AppContext';
import { ACHIEVEMENTS } from '../../utils/data';
import { Flame, Award, Star, Trophy, Lock } from 'lucide-react';

export function Gamification() {
  const { streak, dailyProgress } = useApp();

  // Mock data for gamification
  const totalScore = 2847;
  const currentLevel = 8;
  const nextLevelScore = 3000;
  const levelProgress = Math.round((totalScore / nextLevelScore) * 100);

  const unlockedAchievements = ACHIEVEMENTS.slice(0, 5).map((a) => ({
    ...a,
    unlockedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
  }));

  const lockedAchievements = ACHIEVEMENTS.slice(5);

  const recentPoints = [
    { date: 'Hoje', points: 95, reason: 'Refeições registradas' },
    { date: 'Ontem', points: 92, reason: 'Refeições registradas' },
    { date: 'Há 2 dias', points: 88, reason: 'Refeições registradas' },
    { date: 'Há 3 dias', points: 94, reason: 'Refeições registradas' },
    { date: 'Há 4 dias', points: 96, reason: 'Refeições registradas' }
  ];

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Gamificação</h1>
        <p className="text-muted-foreground">
          Acompanhe seu score, conquistas e evolução
        </p>
      </div>

      {/* Stats Grid * /}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Score Total</p>
                <p className="text-2xl mt-1">{totalScore}</p>
                <p className="text-xs text-muted-foreground mt-1">pontos acumulados</p>
              </div>
              <Star className="size-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Nível Atual</p>
                <p className="text-2xl mt-1">{currentLevel}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {nextLevelScore - totalScore} pts para próximo
                </p>
              </div>
              <Trophy className="size-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Streak Atual</p>
                <p className="text-2xl mt-1">{streak.current}</p>
                <p className="text-xs text-muted-foreground mt-1">dias consecutivos</p>
              </div>
              <Flame className="size-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Conquistas</p>
                <p className="text-2xl mt-1">
                  {unlockedAchievements.length}/{ACHIEVEMENTS.length}
                </p>
                <p className="text-xs text-muted-foreground mt-1">desbloqueadas</p>
              </div>
              <Award className="size-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Level Progress * /}
      <Card>
        <CardHeader>
          <CardTitle>Progresso do Nível</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-sm text-muted-foreground">Nível {currentLevel}</div>
                <div className="text-2xl">{totalScore} pts</div>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Nível {currentLevel + 1}</div>
                <div className="text-2xl">{nextLevelScore} pts</div>
              </div>
            </div>
            <Progress value={levelProgress} className="h-3" />
            <p className="text-sm text-muted-foreground text-center">
              Faltam {nextLevelScore - totalScore} pontos para o próximo nível
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-6">
        {/* Achievements * /}
        <Card>
          <CardHeader>
            <CardTitle>Conquistas Desbloqueadas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {unlockedAchievements.map((achievement) => (
              <div
                key={achievement.id}
                className="flex items-start gap-3 p-3 border rounded-lg bg-accent"
              >
                <div className="text-3xl">{achievement.icon}</div>
                <div className="flex-1">
                  <div className="mb-1">{achievement.name}</div>
                  <p className="text-sm text-muted-foreground">
                    {achievement.description}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Desbloqueado em{' '}
                    {new Date(achievement.unlockedAt!).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Locked Achievements * /}
        <Card>
          <CardHeader>
            <CardTitle>Conquistas Bloqueadas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {lockedAchievements.map((achievement) => (
              <div
                key={achievement.id}
                className="flex items-start gap-3 p-3 border rounded-lg opacity-60"
              >
                <div className="text-3xl relative">
                  {achievement.icon}
                  <Lock className="size-4 absolute -bottom-1 -right-1 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <div className="mb-1">{achievement.name}</div>
                  <p className="text-sm text-muted-foreground">
                    {achievement.description}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Recent Points * /}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Pontos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {recentPoints.map((entry, index) => (
              <div
                key={index}
                className="flex justify-between items-center p-3 border rounded-lg"
              >
                <div>
                  <div className="mb-1">{entry.reason}</div>
                  <p className="text-sm text-muted-foreground">{entry.date}</p>
                </div>
                <div className="text-xl text-green-600">+{entry.points} pts</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
*/

import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Progress } from '../../components/ui/progress';
import { Flame, Award, Star, Trophy, Lock, Sunrise, Users, Medal, Circle, Dumbbell, Utensils } from 'lucide-react';
import { api } from '../../lib/api';
import { toast } from 'sonner';

type AchievementEntry = {
  id: string;
  name: string;
  description: string;
  icon: string;
  points?: number;
  unlockedAt?: string;
};

export function Gamification() {
  const [summary, setSummary] = useState<{
    totalScore: number;
    currentLevel: number;
    nextLevelScore: number;
    currentStreak: number;
    todayScore: number;
    unlockedAchievements: number;
  } | null>(null);
  const [unlockedAchievements, setUnlockedAchievements] = useState<AchievementEntry[]>([]);
  const [lockedAchievements, setLockedAchievements] = useState<AchievementEntry[]>([]);
  const [history, setHistory] = useState<Array<{ date: string; score: number; level: number; streakCount: number }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadGamification = async () => {
      setIsLoading(true);

      try {
        const [summaryResponse, achievementsResponse, historyResponse] = await Promise.all([
          api.gamification.summary(),
          api.gamification.achievements(),
          api.gamification.history(10),
        ]);

        setSummary(summaryResponse);
        setUnlockedAchievements(achievementsResponse.unlocked);
        setLockedAchievements(achievementsResponse.locked);
        setHistory(historyResponse);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Nao foi possivel carregar a gamificacao.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadGamification();
  }, []);

  const previousLevelScore = useMemo(() => {
    if (!summary) {
      return 0;
    }

    return Math.max((summary.currentLevel - 1) * 500, 0);
  }, [summary]);

  const levelProgress = useMemo(() => {
    if (!summary) {
      return 0;
    }

    const denominator = Math.max(summary.nextLevelScore - previousLevelScore, 1);
    return Math.min(100, Math.round(((summary.totalScore - previousLevelScore) / denominator) * 100));
  }, [previousLevelScore, summary]);

  if (isLoading || !summary) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Carregando gamificacao...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Meus pontos</h1>
        <p className="text-muted-foreground">Acompanhe seus pontos, nivel, streak e conquistas em tempo real.</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Score total</p>
                <p className="text-2xl mt-1">{summary.totalScore}</p>
                <p className="text-xs text-muted-foreground mt-1">pontos acumulados</p>
              </div>
              <Star className="size-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Nivel atual</p>
                <p className="text-2xl mt-1">{summary.currentLevel}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {Math.max(summary.nextLevelScore - summary.totalScore, 0)} pts para o proximo
                </p>
              </div>
              <Trophy className="size-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Streak atual</p>
                <p className="text-2xl mt-1">{summary.currentStreak}</p>
                <p className="text-xs text-muted-foreground mt-1">dias consecutivos</p>
              </div>
              <Flame className="size-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Conquistas</p>
                <p className="text-2xl mt-1">
                  {summary.unlockedAchievements}/{summary.unlockedAchievements + lockedAchievements.length}
                </p>
                <p className="text-xs text-muted-foreground mt-1">desbloqueadas</p>
              </div>
              <Award className="size-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Progresso do nivel</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <div className="text-sm text-muted-foreground">Nivel {summary.currentLevel}</div>
                <div className="text-2xl">{summary.totalScore} pts</div>
              </div>
              <div className="text-right">
                <div className="text-sm text-muted-foreground">Proximo alvo</div>
                <div className="text-2xl">{summary.nextLevelScore} pts</div>
              </div>
            </div>
            <Progress value={levelProgress} className="h-3" />
            <p className="text-sm text-muted-foreground text-center">
              Faltam {Math.max(summary.nextLevelScore - summary.totalScore, 0)} pontos para o proximo nivel.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Conquistas desbloqueadas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {unlockedAchievements.length > 0 ? (
              unlockedAchievements.map((achievement) => (
                <div key={achievement.id} className="flex items-start gap-3 p-3 border rounded-lg bg-accent">
                  <div className="shrink-0">{renderAchievementIcon(achievement.icon)}</div>
                  <div className="flex-1">
                    <div className="mb-1">{achievement.name}</div>
                    <p className="text-sm text-muted-foreground">{achievement.description}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {achievement.points ? `+${achievement.points} pts` : 'Conquista registrada'}
                      {achievement.unlockedAt
                        ? ` • ${new Date(achievement.unlockedAt).toLocaleDateString('pt-BR')}`
                        : ''}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Nenhuma conquista desbloqueada ainda.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conquistas bloqueadas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {lockedAchievements.map((achievement) => (
              <div key={achievement.id} className="flex items-start gap-3 p-3 border rounded-lg opacity-70">
                <div className="relative shrink-0">
                  {renderAchievementIcon(achievement.icon)}
                  <Lock className="size-4 absolute -bottom-1 -right-1 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <div className="mb-1">{achievement.name}</div>
                  <p className="text-sm text-muted-foreground">{achievement.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {achievement.points ? `${achievement.points} pts` : 'Conquista bloqueada'}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Historico recente de pontos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {history.length > 0 ? (
              history.map((entry) => (
                <div key={entry.date} className="flex justify-between items-center p-3 border rounded-lg">
                  <div>
                    <div className="mb-1">
                      {new Date(`${entry.date}T00:00:00`).toLocaleDateString('pt-BR')}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Nivel {entry.level} • streak {entry.streakCount}
                    </p>
                  </div>
                  <div className="text-xl text-green-600">+{entry.score} pts</div>
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Nenhum historico disponivel ainda.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function renderAchievementIcon(icon: string) {
  switch (icon) {
    case 'plate':
      return <Utensils className="size-8 text-slate-700" />;
    case 'flame':
      return <Flame className="size-8 text-orange-500" />;
    case 'star':
      return <Star className="size-8 text-yellow-500" />;
    case 'trophy':
      return <Trophy className="size-8 text-amber-500" />;
    case 'protein':
      return <Dumbbell className="size-8 text-emerald-600" />;
    case 'sunrise':
      return <Sunrise className="size-8 text-sky-500" />;
    case 'users':
      return <Users className="size-8 text-indigo-500" />;
    case 'medal':
      return <Medal className="size-8 text-rose-500" />;
    default:
      return <Circle className="size-8 text-muted-foreground" />;
  }
}
