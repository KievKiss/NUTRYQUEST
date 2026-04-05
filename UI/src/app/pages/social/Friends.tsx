/*
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Avatar, AvatarFallback } from '../../components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { useApp } from '../../context/AppContext';
import { Friend } from '../../types';
import { UserPlus, UserCheck, UserX, Search, Flame, Award } from 'lucide-react';
import { toast } from 'sonner';

// Mock data
const mockFriends: Friend[] = [
  {
    id: '1',
    name: 'Ana Silva',
    score: 2950,
    streak: 12,
    status: 'accepted'
  },
  {
    id: '2',
    name: 'Carlos Mendes',
    score: 2780,
    streak: 8,
    status: 'accepted'
  },
  {
    id: '3',
    name: 'Maria Santos',
    score: 3120,
    streak: 15,
    status: 'accepted'
  }
];

const mockPendingReceived: Friend[] = [
  {
    id: '4',
    name: 'Pedro Costa',
    score: 2650,
    streak: 5,
    status: 'pending_received'
  }
];

const mockPendingSent: Friend[] = [
  {
    id: '5',
    name: 'Juliana Ferreira',
    score: 2890,
    streak: 10,
    status: 'pending_sent'
  }
];

export function Friends() {
  const { friends: contextFriends, setFriends } = useApp();
  const [friends, setLocalFriends] = useState<Friend[]>(
    contextFriends.length > 0 ? contextFriends : mockFriends
  );
  const [pendingReceived, setPendingReceived] = useState<Friend[]>(mockPendingReceived);
  const [pendingSent, setPendingSent] = useState<Friend[]>(mockPendingSent);
  const [searchEmail, setSearchEmail] = useState('');

  const acceptFriend = (friendId: string) => {
    const friend = pendingReceived.find((f) => f.id === friendId);
    if (friend) {
      const updatedFriend = { ...friend, status: 'accepted' as const };
      setLocalFriends([...friends, updatedFriend]);
      setFriends([...friends, updatedFriend]);
      setPendingReceived(pendingReceived.filter((f) => f.id !== friendId));
      toast.success(`Você agora é amigo de ${friend.name}!`);
    }
  };

  const rejectFriend = (friendId: string) => {
    const friend = pendingReceived.find((f) => f.id === friendId);
    setPendingReceived(pendingReceived.filter((f) => f.id !== friendId));
    toast.success(`Solicitação de ${friend?.name} recusada`);
  };

  const removeFriend = (friendId: string) => {
    const friend = friends.find((f) => f.id === friendId);
    setLocalFriends(friends.filter((f) => f.id !== friendId));
    setFriends(friends.filter((f) => f.id !== friendId));
    toast.success(`${friend?.name} removido dos amigos`);
  };

  const sendFriendRequest = () => {
    if (!searchEmail) return;
    toast.success(`Solicitação enviada para ${searchEmail}`);
    setSearchEmail('');
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Amigos</h1>
        <p className="text-muted-foreground">
          Conecte-se com amigos e acompanhe o progresso deles
        </p>
      </div>

      {/* Add Friend * /}
      <Card>
        <CardHeader>
          <CardTitle>Adicionar Amigo</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por e-mail..."
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button onClick={sendFriendRequest} disabled={!searchEmail}>
              <UserPlus className="size-4 mr-2" />
              Enviar Solicitação
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Pending Requests * /}
      {pendingReceived.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Solicitações Pendentes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingReceived.map((friend) => (
              <div
                key={friend.id}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>
                      {friend.name.split(' ').map((n) => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="mb-1">{friend.name}</div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Award className="size-3" />
                        {friend.score} pts
                      </div>
                      <div className="flex items-center gap-1">
                        <Flame className="size-3" />
                        {friend.streak} dias
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => acceptFriend(friend.id)}>
                    <UserCheck className="size-4 mr-2" />
                    Aceitar
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => rejectFriend(friend.id)}
                  >
                    <UserX className="size-4 mr-2" />
                    Recusar
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Friends List * /}
      <Tabs defaultValue="friends">
        <TabsList>
          <TabsTrigger value="friends">
            Meus Amigos ({friends.length})
          </TabsTrigger>
          <TabsTrigger value="pending">
            Enviadas ({pendingSent.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="friends" className="mt-6">
          <Card>
            <CardContent className="pt-6">
              {friends.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p>Você ainda não tem amigos adicionados</p>
                  <p className="text-sm mt-1">
                    Use a busca acima para encontrar e adicionar amigos
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {friends.map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback>
                            {friend.name.split(' ').map((n) => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="mb-1">{friend.name}</div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Award className="size-3" />
                              {friend.score} pts
                            </div>
                            <div className="flex items-center gap-1">
                              <Flame className="size-3" />
                              {friend.streak} dias
                            </div>
                          </div>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => removeFriend(friend.id)}
                      >
                        Remover
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pending" className="mt-6">
          <Card>
            <CardContent className="pt-6">
              {pendingSent.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p>Nenhuma solicitação pendente</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingSent.map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback>
                            {friend.name.split(' ').map((n) => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="mb-1">{friend.name}</div>
                          <p className="text-sm text-muted-foreground">
                            Aguardando confirmação
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
*/

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { useApp } from '../../context/AppContext';
import { FriendRequest, FriendSuggestion } from '../../types';
import { Copy, UserPlus, UserCheck, UserX, Search, Flame, Award } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../lib/api';

export function Friends() {
  const { user, friends, refreshAppData } = useApp();
  const [receivedRequests, setReceivedRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FriendSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const loadSocialData = async () => {
    setIsLoading(true);

    try {
      const [requests] = await Promise.all([api.friends.requests(), refreshAppData()]);
      setReceivedRequests(requests.received);
      setSentRequests(requests.sent);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel carregar seus amigos.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadSocialData();
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      setIsSearching(true);

      try {
        const results = await api.friends.search(searchQuery.trim());
        setSearchResults(results);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Nao foi possivel buscar usuarios agora.');
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [searchQuery]);

  const acceptFriend = async (requestId: string) => {
    setIsSubmitting(true);

    try {
      await api.friends.accept(requestId);
      await loadSocialData();
      toast.success('Solicitacao aceita com sucesso.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel aceitar a solicitacao.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const rejectFriend = async (requestId: string) => {
    setIsSubmitting(true);

    try {
      await api.friends.reject(requestId);
      await loadSocialData();
      toast.success('Solicitacao recusada.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel recusar a solicitacao.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const removeFriend = async (friendId: string) => {
    setIsSubmitting(true);

    try {
      await api.friends.remove(friendId);
      await loadSocialData();
      toast.success('Amigo removido com sucesso.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel remover este amigo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const sendFriendRequest = async (target: FriendSuggestion) => {
    if (!target.id) {
      return;
    }

    setIsSubmitting(true);

    try {
      await api.friends.send({ targetUserId: target.id });
      setSearchQuery('');
      setSearchResults([]);
      await loadSocialData();
      toast.success('Solicitacao enviada.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel enviar a solicitacao.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyFriendCode = async () => {
    if (!user?.friendCode) {
      return;
    }

    try {
      await navigator.clipboard.writeText(user.friendCode);
      toast.success('Codigo de amigo copiado.');
    } catch {
      toast.error('Nao foi possivel copiar o codigo agora.');
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Amigos</h1>
        <p className="text-muted-foreground">Gerencie amizades, convites recebidos e solicitacoes enviadas.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Adicionar amigo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border p-4">
            <div className="text-sm">Seu codigo de amigo</div>
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="font-mono text-lg">{user?.friendCode || 'Carregando...'}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => void copyFriendCode()} disabled={!user?.friendCode}>
                <Copy className="size-4 mr-2" />
                Copiar
              </Button>
            </div>
          </div>

          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Digite o nome, apelido ou codigo do amigo..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-3">
            {isSearching ? (
              <div className="text-sm text-muted-foreground">Buscando pessoas...</div>
            ) : searchQuery.trim().length >= 2 ? (
              searchResults.length > 0 ? (
                searchResults.map((result) => (
                  <div key={result.id} className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        {result.avatar ? <AvatarImage src={result.avatar} alt={result.nickname || result.name} /> : null}
                        <AvatarFallback>{(result.nickname || result.name).slice(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="mb-1">{result.nickname || result.name}</div>
                        <p className="text-sm text-muted-foreground">
                          {result.nickname ? `${result.name} • ` : ''}
                          {result.friendCode}
                        </p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                          <div className="flex items-center gap-1">
                            <Award className="size-3" />
                            {result.score} pts
                          </div>
                          <div className="flex items-center gap-1">
                            <Flame className="size-3" />
                            {result.streak} dias
                          </div>
                        </div>
                      </div>
                    </div>
                    <Button onClick={() => void sendFriendRequest(result)} disabled={isSubmitting}>
                      <UserPlus className="size-4 mr-2" />
                      Adicionar
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground">
                  Nenhum usuario encontrado. Tente pelo apelido, nome ou codigo de amigo.
                </div>
              )
            ) : (
              <div className="text-sm text-muted-foreground">
                Pesquise pelo nome, apelido ou codigo do amigo. Nao e mais necessario usar e-mail.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="friends">
        <TabsList>
          <TabsTrigger value="friends">Meus amigos ({friends.length})</TabsTrigger>
          <TabsTrigger value="received">Recebidas ({receivedRequests.length})</TabsTrigger>
          <TabsTrigger value="sent">Enviadas ({sentRequests.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="friends" className="mt-6">
          <Card>
            <CardContent className="pt-6">
              {friends.length > 0 ? (
                <div className="space-y-3">
                  {friends.map((friend) => (
                    <div key={friend.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          {friend.avatar ? <AvatarImage src={friend.avatar} alt={friend.nickname || friend.name} /> : null}
                          <AvatarFallback>{(friend.nickname || friend.name).split(' ').map((part) => part[0]).join('').slice(0, 2)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="mb-1">{friend.nickname || friend.name}</div>
                          <p className="text-sm text-muted-foreground">
                            {friend.nickname ? `${friend.name} • ` : ''}
                            {friend.friendCode || 'Sem codigo'}
                          </p>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Award className="size-3" />
                              {friend.score} pts
                            </div>
                            <div className="flex items-center gap-1">
                              <Flame className="size-3" />
                              {friend.streak} dias
                            </div>
                          </div>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => void removeFriend(friend.id)} disabled={isSubmitting}>
                        Remover
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  {isLoading ? 'Carregando amigos...' : 'Voce ainda nao tem amigos adicionados.'}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="received" className="mt-6">
          <Card>
            <CardContent className="pt-6 space-y-3">
              {receivedRequests.length > 0 ? (
                receivedRequests.map((request) => (
                  <div key={request.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        {request.user.avatar ? <AvatarImage src={request.user.avatar} alt={request.user.nickname || request.user.name} /> : null}
                        <AvatarFallback>{(request.user.nickname || request.user.name).split(' ').map((part) => part[0]).join('').slice(0, 2)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="mb-1">{request.user.nickname || request.user.name}</div>
                        <p className="text-sm text-muted-foreground">
                          {request.user.nickname ? `${request.user.name} • ` : ''}
                          {request.user.friendCode || 'Sem codigo'}
                        </p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Award className="size-3" />
                            {request.user.score ?? 0} pts
                          </div>
                          <div className="flex items-center gap-1">
                            <Flame className="size-3" />
                            {request.user.streak ?? 0} dias
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => void acceptFriend(request.id)} disabled={isSubmitting}>
                        <UserCheck className="size-4 mr-2" />
                        Aceitar
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => void rejectFriend(request.id)} disabled={isSubmitting}>
                        <UserX className="size-4 mr-2" />
                        Recusar
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  {isLoading ? 'Carregando convites...' : 'Nenhuma solicitacao recebida.'}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sent" className="mt-6">
          <Card>
            <CardContent className="pt-6 space-y-3">
              {sentRequests.length > 0 ? (
                sentRequests.map((request) => (
                  <div key={request.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        {request.user.avatar ? <AvatarImage src={request.user.avatar} alt={request.user.nickname || request.user.name} /> : null}
                        <AvatarFallback>{(request.user.nickname || request.user.name).split(' ').map((part) => part[0]).join('').slice(0, 2)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="mb-1">{request.user.nickname || request.user.name}</div>
                        <p className="text-sm text-muted-foreground">
                          {request.user.nickname ? `${request.user.name} • ` : ''}
                          {request.user.friendCode || 'Sem codigo'}
                        </p>
                        <p className="text-sm text-muted-foreground">Solicitacao enviada em {new Date(request.createdAt).toLocaleDateString('pt-BR')}</p>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">Aguardando resposta</div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  {isLoading ? 'Carregando solicitacoes...' : 'Nenhuma solicitacao pendente.'}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
