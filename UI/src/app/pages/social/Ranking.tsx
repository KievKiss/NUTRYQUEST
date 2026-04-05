/*
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { RankingEntry } from '../../types';
import { Trophy, Medal, Award, Flame } from 'lucide-react';

// Mock data
const globalRanking: RankingEntry[] = [
  { rank: 1, user: { id: '1', name: 'Lucas Martins' }, score: 3850, streak: 28 },
  { rank: 2, user: { id: '2', name: 'Fernanda Lima' }, score: 3720, streak: 25 },
  { rank: 3, user: { id: '3', name: 'Roberto Alves' }, score: 3580, streak: 21 },
  { rank: 4, user: { id: '4', name: 'Carla Souza' }, score: 3420, streak: 19 },
  { rank: 5, user: { id: '5', name: 'André Costa' }, score: 3280, streak: 17 },
  { rank: 6, user: { id: '6', name: 'Juliana Pereira' }, score: 3150, streak: 16 },
  { rank: 7, user: { id: '7', name: 'Ricardo Santos' }, score: 3020, streak: 14 },
  { rank: 8, user: { id: '8', name: 'Patrícia Oliveira' }, score: 2950, streak: 13 },
  { rank: 9, user: { id: '9', name: 'Gustavo Silva' }, score: 2880, streak: 12 },
  { rank: 10, user: { id: '10', name: 'Beatriz Rocha' }, score: 2790, streak: 11 }
];

const friendsRanking: RankingEntry[] = [
  { rank: 1, user: { id: '3', name: 'Maria Santos' }, score: 3120, streak: 15 },
  { rank: 2, user: { id: '1', name: 'Ana Silva' }, score: 2950, streak: 12 },
  { rank: 3, user: { id: 'current', name: 'Você' }, score: 2847, streak: 8 },
  { rank: 4, user: { id: '5', name: 'Juliana Ferreira' }, score: 2890, streak: 10 },
  { rank: 5, user: { id: '2', name: 'Carlos Mendes' }, score: 2780, streak: 8 }
];

export function Ranking() {
  const [view, setView] = useState<'global' | 'friends'>('friends');

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="size-6 text-yellow-500" />;
      case 2:
        return <Medal className="size-6 text-gray-400" />;
      case 3:
        return <Medal className="size-6 text-orange-600" />;
      default:
        return <div className="size-6 flex items-center justify-center text-muted-foreground">{rank}</div>;
    }
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
    if (rank === 2) return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    if (rank === 3) return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
    return 'bg-muted text-muted-foreground';
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Ranking</h1>
        <p className="text-muted-foreground">
          Veja sua posição entre amigos e globalmente
        </p>
      </div>

      {/* Current User Stats * /}
      <Card className="border-primary">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-16">
                <AvatarFallback className="text-xl">V</AvatarFallback>
              </Avatar>
              <div>
                <h3 className="text-xl mb-1">Sua Posição</h3>
                <p className="text-sm text-muted-foreground">
                  {view === 'friends' ? 'Entre amigos' : 'Ranking global'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-8">
              <div className="text-center">
                <div className="text-4xl mb-1">
                  {view === 'friends' ? '3º' : '124º'}
                </div>
                <p className="text-sm text-muted-foreground">Posição</p>
              </div>
              <div className="text-center">
                <div className="text-4xl mb-1">2847</div>
                <p className="text-sm text-muted-foreground">Score</p>
              </div>
              <div className="text-center">
                <div className="text-4xl mb-1 flex items-center justify-center gap-2">
                  8 <Flame className="size-6 text-orange-500" />
                </div>
                <p className="text-sm text-muted-foreground">Streak</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Rankings * /}
      <Tabs value={view} onValueChange={(v) => setView(v as 'global' | 'friends')}>
        <TabsList>
          <TabsTrigger value="friends">Ranking de Amigos</TabsTrigger>
          <TabsTrigger value="global">Ranking Global</TabsTrigger>
        </TabsList>

        <TabsContent value="friends" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Top Amigos</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {friendsRanking.map((entry) => {
                  const isCurrentUser = entry.user.id === 'current';

                  return (
                    <div
                      key={entry.user.id}
                      className={`flex items-center justify-between p-4 rounded-lg border ${
                        isCurrentUser ? 'border-primary bg-primary/5' : ''
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 flex justify-center">
                          {getRankIcon(entry.rank)}
                        </div>
                        <Avatar>
                          <AvatarFallback>
                            {entry.user.name.split(' ').map((n) => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="mb-1">
                            {entry.user.name}
                            {isCurrentUser && (
                              <span className="ml-2 text-xs text-primary">(Você)</span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Award className="size-3" />
                              {entry.score} pts
                            </div>
                            <div className="flex items-center gap-1">
                              <Flame className="size-3" />
                              {entry.streak} dias
                            </div>
                          </div>
                        </div>
                      </div>
                      <div
                        className={`px-3 py-1 rounded-full text-sm ${getRankBadge(
                          entry.rank
                        )}`}
                      >
                        #{entry.rank}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="global" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Top 10 Global</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {globalRanking.map((entry) => (
                  <div
                    key={entry.user.id}
                    className="flex items-center justify-between p-4 rounded-lg border"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 flex justify-center">
                        {getRankIcon(entry.rank)}
                      </div>
                      <Avatar>
                        <AvatarFallback>
                          {entry.user.name.split(' ').map((n) => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="mb-1">{entry.user.name}</div>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Award className="size-3" />
                            {entry.score} pts
                          </div>
                          <div className="flex items-center gap-1">
                            <Flame className="size-3" />
                            {entry.streak} dias
                          </div>
                        </div>
                      </div>
                    </div>
                    <div
                      className={`px-3 py-1 rounded-full text-sm ${getRankBadge(
                        entry.rank
                      )}`}
                    >
                      #{entry.rank}
                    </div>
                  </div>
                ))}
              </div>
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
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { useApp } from '../../context/AppContext';
import { RankingEntry } from '../../types';
import { Trophy, Medal, Award, Flame } from 'lucide-react';
import { api } from '../../lib/api';
import { toast } from 'sonner';

export function Ranking() {
  const { user, streak } = useApp();
  const [view, setView] = useState<'global' | 'friends'>('friends');
  const [friendsRanking, setFriendsRanking] = useState<RankingEntry[]>([]);
  const [globalRanking, setGlobalRanking] = useState<RankingEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadRanking = async () => {
      setIsLoading(true);

      try {
        const [friendsResponse, globalResponse] = await Promise.all([
          api.ranking.friends(),
          api.ranking.global(10),
        ]);

        setFriendsRanking(friendsResponse);
        setGlobalRanking(globalResponse);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Nao foi possivel carregar o ranking.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadRanking();
  }, []);

  const currentFriendsEntry = useMemo(
    () => friendsRanking.find((entry) => entry.user.id === user?.id) ?? null,
    [friendsRanking, user?.id],
  );

  const currentGlobalEntry = useMemo(
    () => globalRanking.find((entry) => entry.user.id === user?.id) ?? null,
    [globalRanking, user?.id],
  );

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Ranking</h1>
        <p className="text-muted-foreground">Compare sua posicao entre amigos e no top global.</p>
      </div>

      <Card className="border-primary">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="size-16">
                <AvatarFallback className="text-xl">
                  {user?.name ? user.name.split(' ').map((part) => part[0]).join('').slice(0, 2) : 'U'}
                </AvatarFallback>
              </Avatar>
              <div>
                <h3 className="text-xl mb-1">Sua posicao</h3>
                <p className="text-sm text-muted-foreground">
                  {view === 'friends' ? 'Entre amigos' : 'No top global carregado'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-8">
              <div className="text-center">
                <div className="text-4xl mb-1">
                  {view === 'friends'
                    ? currentFriendsEntry
                      ? `${currentFriendsEntry.rank}o`
                      : '--'
                    : currentGlobalEntry
                      ? `${currentGlobalEntry.rank}o`
                      : 'fora'}
                </div>
                <p className="text-sm text-muted-foreground">Posicao</p>
              </div>
              <div className="text-center">
                <div className="text-4xl mb-1">
                  {view === 'friends'
                    ? currentFriendsEntry?.score ?? 0
                    : currentGlobalEntry?.score ?? currentFriendsEntry?.score ?? 0}
                </div>
                <p className="text-sm text-muted-foreground">Score</p>
              </div>
              <div className="text-center">
                <div className="text-4xl mb-1 flex items-center justify-center gap-2">
                  {view === 'friends'
                    ? currentFriendsEntry?.streak ?? streak.current
                    : currentGlobalEntry?.streak ?? streak.current}{' '}
                  <Flame className="size-6 text-orange-500" />
                </div>
                <p className="text-sm text-muted-foreground">Streak</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={view} onValueChange={(value) => setView(value as 'global' | 'friends')}>
        <TabsList>
          <TabsTrigger value="friends">Ranking de amigos</TabsTrigger>
          <TabsTrigger value="global">Top 10 global</TabsTrigger>
        </TabsList>

        <TabsContent value="friends" className="mt-6">
          <RankingList entries={friendsRanking} isLoading={isLoading} emptyMessage="Adicione amigos para aparecer no ranking." />
        </TabsContent>

        <TabsContent value="global" className="mt-6">
          <RankingList entries={globalRanking} isLoading={isLoading} emptyMessage="Ainda nao ha dados suficientes no ranking global." />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RankingList({
  entries,
  isLoading,
  emptyMessage,
}: {
  entries: RankingEntry[];
  isLoading: boolean;
  emptyMessage: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{entries.length > 0 ? 'Posicoes atuais' : 'Sem resultados'}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Carregando ranking...</div>
        ) : entries.length > 0 ? (
          <div className="space-y-2">
            {entries.map((entry) => (
              <div key={entry.user.id} className="flex items-center justify-between p-4 rounded-lg border">
                <div className="flex items-center gap-4">
                  <div className="w-12 flex justify-center">{getRankIcon(entry.rank)}</div>
                  <Avatar>
                    <AvatarFallback>{entry.user.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="mb-1">{entry.user.name}</div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Award className="size-3" />
                        {entry.score} pts
                      </div>
                      <div className="flex items-center gap-1">
                        <Flame className="size-3" />
                        {entry.streak} dias
                      </div>
                    </div>
                  </div>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm ${getRankBadge(entry.rank)}`}>#{entry.rank}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">{emptyMessage}</div>
        )}
      </CardContent>
    </Card>
  );
}

function getRankIcon(rank: number) {
  switch (rank) {
    case 1:
      return <Trophy className="size-6 text-yellow-500" />;
    case 2:
      return <Medal className="size-6 text-slate-400" />;
    case 3:
      return <Medal className="size-6 text-orange-600" />;
    default:
      return <div className="size-6 flex items-center justify-center text-muted-foreground">{rank}</div>;
  }
}

function getRankBadge(rank: number) {
  if (rank === 1) return 'bg-yellow-100 text-yellow-800';
  if (rank === 2) return 'bg-slate-100 text-slate-800';
  if (rank === 3) return 'bg-orange-100 text-orange-800';
  return 'bg-muted text-muted-foreground';
}
