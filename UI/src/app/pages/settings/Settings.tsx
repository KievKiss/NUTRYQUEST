/*
import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { useApp } from '../../context/AppContext';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group';
import { Separator } from '../../components/ui/separator';
import { Copy, LogOut, User, Activity, Utensils } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ActivityLevel, Gender } from '../../types';
import { ACTIVITY_LEVELS } from '../../utils/data';
import { validateEmail } from '../../lib/validation';
import { api } from '../../lib/api';

export function Settings() {
  const navigate = useNavigate();
  const { user, userProfile, meals: contextMeals, updateProfile, updateMealTemplates, logout, deleteAccount } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar || '');
  const [age, setAge] = useState(userProfile?.age || 25);
  const [gender, setGender] = useState<Gender>(userProfile?.gender || 'male');
  const [weight, setWeight] = useState(userProfile?.weight || 70);
  const [height, setHeight] = useState(userProfile?.height || 170);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    userProfile?.activityLevel || 'moderate'
  );

  const [meals, setMeals] = useState([
    { name: 'Café da Manhã', time: '08:00' },
    { name: 'Almoço', time: '12:00' },
    { name: 'Jantar', time: '19:00' }
  ]);

  const handleSaveProfile = () => {
    if (userProfile && user) {
      setUserProfile({
        ...userProfile,
        ...user,
        name,
        email,
        age,
        gender,
        weight,
        height,
        activityLevel
      });
      toast.success('Perfil atualizado com sucesso!');
    }
  };

  const handleSaveMeals = () => {
    toast.success('Refeições atualizadas com sucesso!');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
    toast.success('Logout realizado com sucesso');
  };

  const addMeal = () => {
    if (meals.length < 6) {
      setMeals([...meals, { name: '', time: '15:00' }]);
    }
  };

  const removeMeal = (index: number) => {
    if (meals.length > 3) {
      setMeals(meals.filter((_, i) => i !== index));
    }
  };

  const updateMeal = (index: number, field: 'name' | 'time', value: string) => {
    const updated = [...meals];
    updated[index] = { ...updated[index], [field]: value };
    setMeals(updated);
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Configurações</h1>
        <p className="text-muted-foreground">
          Gerencie suas informações e preferências
        </p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">
            <User className="size-4 mr-2" />
            Perfil
          </TabsTrigger>
          <TabsTrigger value="physical">
            <Activity className="size-4 mr-2" />
            Dados Físicos
          </TabsTrigger>
          <TabsTrigger value="meals">
            <Utensils className="size-4 mr-2" />
            Refeições
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informações Pessoais</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                />
              </div>

              <Button onClick={handleSaveProfile}>Salvar Alterações</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Conta</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="mb-2">Sair da Conta</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Desconectar desta conta e retornar à tela de login
                </p>
                <Button variant="outline" onClick={handleLogout}>
                  <LogOut className="size-4 mr-2" />
                  Sair
                </Button>
              </div>

              <Separator />

              <div>
                <h4 className="mb-2 text-destructive">Zona de Perigo</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Apagar permanentemente sua conta e todos os dados associados
                </p>
                <Button variant="destructive">Excluir Conta</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="physical" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Dados Físicos e Atividade</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="age">Idade</Label>
                  <Input
                    id="age"
                    type="number"
                    value={age}
                    onChange={(e) => setAge(parseInt(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Gênero</Label>
                  <RadioGroup value={gender} onValueChange={(v) => setGender(v as Gender)}>
                    <div className="flex gap-4">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="male" id="male-settings" />
                        <Label htmlFor="male-settings" className="cursor-pointer">
                          Masculino
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="female" id="female-settings" />
                        <Label htmlFor="female-settings" className="cursor-pointer">
                          Feminino
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="other" id="other-settings" />
                        <Label htmlFor="other-settings" className="cursor-pointer">
                          Outro
                        </Label>
                      </div>
                    </div>
                  </RadioGroup>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="weight">Peso (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.1"
                    value={weight}
                    onChange={(e) => setWeight(parseFloat(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="height">Altura (cm)</Label>
                  <Input
                    id="height"
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(parseInt(e.target.value))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Nível de Atividade Física</Label>
                <RadioGroup
                  value={activityLevel}
                  onValueChange={(v) => setActivityLevel(v as ActivityLevel)}
                >
                  <div className="space-y-3">
                    {Object.entries(ACTIVITY_LEVELS).map(([key, level]) => (
                      <div
                        key={key}
                        className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                          activityLevel === key
                            ? 'border-primary bg-primary/5'
                            : 'hover:border-primary/50'
                        }`}
                        onClick={() => setActivityLevel(key as ActivityLevel)}
                      >
                        <div className="flex items-start space-x-3">
                          <RadioGroupItem value={key} id={`activity-${key}`} />
                          <div className="flex-1">
                            <Label htmlFor={`activity-${key}`} className="cursor-pointer">
                              {level.title}
                            </Label>
                            <p className="text-sm text-muted-foreground mt-1">
                              {level.description}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              </div>

              <Button onClick={handleSaveProfile}>Salvar Alterações</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="meals" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Configuração de Refeições</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Defina o nome e horário das suas refeições diárias (mínimo 3, máximo 6)
              </p>

              <div className="space-y-3">
                {meals.map((meal, index) => (
                  <div key={index} className="flex gap-3">
                    <div className="flex-1">
                      <Input
                        placeholder="Nome da refeição"
                        value={meal.name}
                        onChange={(e) => updateMeal(index, 'name', e.target.value)}
                      />
                    </div>
                    <div className="w-32">
                      <Input
                        type="time"
                        value={meal.time}
                        onChange={(e) => updateMeal(index, 'time', e.target.value)}
                      />
                    </div>
                    {meals.length > 3 && (
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => removeMeal(index)}
                      >
                        ×
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              {meals.length < 6 && (
                <Button variant="outline" onClick={addMeal} className="w-full">
                  Adicionar Refeição
                </Button>
              )}

              <Button onClick={handleSaveMeals}>Salvar Alterações</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
*/

import React, { useEffect, useRef, useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { useApp } from '../../context/AppContext';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group';
import { Separator } from '../../components/ui/separator';
import { Copy, LogOut, User, Activity, Utensils } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { ActivityLevel, Gender } from '../../types';
import { ACTIVITY_LEVELS } from '../../utils/data';
import { validateEmail } from '../../lib/validation';

export function Settings() {
  const navigate = useNavigate();
  const {
    user,
    userProfile,
    meals: contextMeals,
    updateProfile,
    uploadAvatar,
    updateMealTemplates,
    logout,
    deleteAccount,
  } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [nickname, setNickname] = useState(user?.nickname || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar || '');
  const [age, setAge] = useState(userProfile?.age || 25);
  const [gender, setGender] = useState<Gender>(userProfile?.gender || 'male');
  const [weight, setWeight] = useState(userProfile?.weight || 70);
  const [height, setHeight] = useState(userProfile?.height || 170);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    userProfile?.activityLevel || 'moderate',
  );
  const [meals, setMeals] = useState<Array<{ name: string; time: string }>>([]);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingMeals, setIsSavingMeals] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [selectedAvatarName, setSelectedAvatarName] = useState('');
  const emailError = email ? validateEmail(email) : null;
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(user?.name || '');
    setNickname(user?.nickname || '');
    setEmail(user?.email || '');
    setAvatarUrl(user?.avatar || '');
    setSelectedAvatarName('');
    setAge(userProfile?.age || 25);
    setGender(userProfile?.gender || 'male');
    setWeight(userProfile?.weight || 70);
    setHeight(userProfile?.height || 170);
    setActivityLevel(userProfile?.activityLevel || 'moderate');
  }, [user, userProfile]);

  useEffect(() => {
    if (contextMeals.length > 0) {
      setMeals(contextMeals.map((meal) => ({ name: meal.name, time: meal.scheduledTime })));
      return;
    }

    setMeals([
      { name: 'Cafe da Manha', time: '08:00' },
      { name: 'Almoco', time: '12:00' },
      { name: 'Jantar', time: '19:00' },
    ]);
  }, [contextMeals]);

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      toast.error('Informe seu nome.');
      return;
    }

    if (emailError) {
      toast.error(emailError);
      return;
    }

    setIsSavingProfile(true);

    try {
      await updateProfile({
        name: name.trim(),
        nickname: nickname.trim(),
        email: email.trim(),
        age,
        gender,
        weightKg: weight,
        heightCm: height,
        activityLevel,
      });
      toast.success('Perfil atualizado com sucesso.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel atualizar o perfil.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSaveMeals = async () => {
    const sanitizedMeals = meals
      .map((meal) => ({ name: meal.name.trim(), time: meal.time.trim() }))
      .filter((meal) => meal.name && meal.time);

    if (sanitizedMeals.length < 3) {
      toast.error('Cadastre pelo menos 3 refeicoes validas.');
      return;
    }

    setIsSavingMeals(true);

    try {
      await updateMealTemplates(sanitizedMeals);
      toast.success('Refeicoes atualizadas com sucesso.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel atualizar as refeicoes.');
    } finally {
      setIsSavingMeals(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login', { replace: true });
      toast.success('Logout realizado com sucesso.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel sair agora.');
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm('Tem certeza que deseja excluir sua conta? Esta acao nao pode ser desfeita.');

    if (!confirmed) {
      return;
    }

    setIsDeleting(true);

    try {
      await deleteAccount();
      navigate('/login', { replace: true });
      toast.success('Conta removida com sucesso.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel excluir sua conta.');
    } finally {
      setIsDeleting(false);
    }
  };

  const copyFriendCode = async () => {
    if (!user?.friendCode || !navigator.clipboard?.writeText) {
      return;
    }

    try {
      await navigator.clipboard.writeText(user.friendCode);
      toast.success('Codigo de amigo copiado.');
    } catch {
      toast.error('Nao foi possivel copiar o codigo agora.');
    }
  };

  const handleAvatarSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Envie uma imagem JPG, PNG ou WEBP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('A foto precisa ter no maximo 5 MB.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setAvatarUrl(previewUrl);
    setSelectedAvatarName(file.name);
    setIsUploadingAvatar(true);

    try {
      await uploadAvatar(file);
      toast.success('Foto de perfil atualizada com sucesso.');
    } catch (error) {
      setAvatarUrl(user?.avatar || '');
      setSelectedAvatarName('');
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel enviar a foto agora.');
    } finally {
      URL.revokeObjectURL(previewUrl);
      setIsUploadingAvatar(false);
    }
  };

  const addMeal = () => {
    if (meals.length < 6) {
      setMeals([...meals, { name: '', time: '15:00' }]);
    }
  };

  const removeMeal = (index: number) => {
    if (meals.length > 3) {
      setMeals(meals.filter((_, currentIndex) => currentIndex !== index));
    }
  };

  const updateMeal = (index: number, field: 'name' | 'time', value: string) => {
    const updated = [...meals];
    updated[index] = { ...updated[index], [field]: value };
    setMeals(updated);
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl mb-1">Configuracoes</h1>
        <p className="text-muted-foreground">Gerencie suas informacoes e preferencias.</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">
            <User className="size-4 mr-2" />
            Perfil
          </TabsTrigger>
          <TabsTrigger value="physical">
            <Activity className="size-4 mr-2" />
            Dados fisicos
          </TabsTrigger>
          <TabsTrigger value="meals">
            <Utensils className="size-4 mr-2" />
            Refeicoes
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informacoes pessoais</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4 rounded-lg border p-4">
                <Avatar className="size-16">
                  {avatarUrl ? <AvatarImage src={avatarUrl} alt={name || 'Perfil'} /> : null}
                  <AvatarFallback>{(nickname || name || 'U').slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="space-y-1">
                  <div className="text-sm">Adicione uma foto de perfil e um apelido para seus amigos te encontrarem.</div>
                  <p className="text-xs text-muted-foreground">
                    Seu codigo de amigo: <span className="font-mono">{user?.friendCode || 'Carregando...'}</span>
                  </p>
                  <Button type="button" variant="outline" size="sm" onClick={() => void copyFriendCode()} disabled={!user?.friendCode}>
                    <Copy className="size-4 mr-2" />
                    Copiar codigo
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Foto de perfil</Label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleAvatarSelected}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={isUploadingAvatar}
                  >
                    {isUploadingAvatar ? 'Enviando foto...' : 'Escolher foto do computador'}
                  </Button>
                  <p className="text-xs text-muted-foreground">JPG, PNG ou WEBP com ate 5 MB.</p>
                </div>
                {selectedAvatarName ? (
                  <p className="text-xs text-muted-foreground">Arquivo selecionado: {selectedAvatarName}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input id="name" value={name} onChange={(event) => setName(event.target.value)} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nickname">Apelido</Label>
                <Input
                  id="nickname"
                  value={nickname}
                  onChange={(event) => setNickname(event.target.value)}
                  placeholder="Como seus amigos vao te encontrar"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  aria-invalid={Boolean(emailError)}
                />
                {emailError ? <p className="text-xs text-destructive">{emailError}</p> : null}
              </div>

              <Button onClick={handleSaveProfile} disabled={isSavingProfile || Boolean(emailError)}>
                {isSavingProfile ? 'Salvando...' : 'Salvar alteracoes'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Conta</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="mb-2">Sair da conta</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Desconecta esta sessao e retorna para o login.
                </p>
                <Button variant="outline" onClick={handleLogout}>
                  <LogOut className="size-4 mr-2" />
                  Sair
                </Button>
              </div>

              <Separator />

              <div>
                <h4 className="mb-2 text-destructive">Zona de perigo</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Exclui permanentemente sua conta e os dados associados.
                </p>
                <Button variant="destructive" onClick={handleDeleteAccount} disabled={isDeleting}>
                  {isDeleting ? 'Excluindo...' : 'Excluir conta'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="physical" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Dados fisicos e atividade</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="age">Idade</Label>
                  <Input id="age" type="number" value={age} onChange={(event) => setAge(Number(event.target.value) || 0)} />
                </div>

                <div className="space-y-2">
                  <Label>Genero</Label>
                  <RadioGroup value={gender} onValueChange={(value) => setGender(value as Gender)}>
                    <div className="flex gap-4">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="male" id="male-settings" />
                        <Label htmlFor="male-settings" className="cursor-pointer">
                          Masculino
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="female" id="female-settings" />
                        <Label htmlFor="female-settings" className="cursor-pointer">
                          Feminino
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="other" id="other-settings" />
                        <Label htmlFor="other-settings" className="cursor-pointer">
                          Outro
                        </Label>
                      </div>
                    </div>
                  </RadioGroup>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="weight">Peso (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.1"
                    value={weight}
                    onChange={(event) => setWeight(Number(event.target.value) || 0)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="height">Altura (cm)</Label>
                  <Input
                    id="height"
                    type="number"
                    value={height}
                    onChange={(event) => setHeight(Number(event.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Nivel de atividade fisica</Label>
                <RadioGroup value={activityLevel} onValueChange={(value) => setActivityLevel(value as ActivityLevel)}>
                  <div className="space-y-3">
                    {Object.entries(ACTIVITY_LEVELS).map(([key, level]) => (
                      <div
                        key={key}
                        className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                          activityLevel === key ? 'border-primary bg-primary/5' : 'hover:border-primary/50'
                        }`}
                        onClick={() => setActivityLevel(key as ActivityLevel)}
                      >
                        <div className="flex items-start space-x-3">
                          <RadioGroupItem value={key} id={`activity-${key}`} />
                          <div className="flex-1">
                            <Label htmlFor={`activity-${key}`} className="cursor-pointer">
                              {level.title}
                            </Label>
                            <p className="text-sm text-muted-foreground mt-1">{level.description}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              </div>

              <Button onClick={handleSaveProfile} disabled={isSavingProfile || Boolean(emailError)}>
                {isSavingProfile ? 'Salvando...' : 'Salvar alteracoes'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="meals" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Configuracao de refeicoes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Defina o nome e o horario das suas refeicoes diarias. Minimo de 3 e maximo de 6.
              </p>

              <div className="space-y-3">
                {meals.map((meal, index) => (
                  <div key={`${meal.name}-${index}`} className="flex gap-3">
                    <div className="flex-1">
                      <Input
                        placeholder="Nome da refeicao"
                        value={meal.name}
                        onChange={(event) => updateMeal(index, 'name', event.target.value)}
                      />
                    </div>
                    <div className="w-32">
                      <Input
                        type="time"
                        value={meal.time}
                        onChange={(event) => updateMeal(index, 'time', event.target.value)}
                      />
                    </div>
                    {meals.length > 3 ? (
                      <Button variant="outline" size="icon" onClick={() => removeMeal(index)}>
                        X
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>

              {meals.length < 6 ? (
                <Button variant="outline" onClick={addMeal} className="w-full">
                  Adicionar refeicao
                </Button>
              ) : null}

              <Button onClick={handleSaveMeals} disabled={isSavingMeals}>
                {isSavingMeals ? 'Salvando...' : 'Salvar alteracoes'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
