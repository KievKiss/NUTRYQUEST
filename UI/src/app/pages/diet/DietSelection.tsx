import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { useApp } from '../../context/AppContext';
import { DietType } from '../../types';
import { calculateBMR, calculateTDEE, calculateDietMacros } from '../../utils/data';
import { Check, Info } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../lib/api';

export function DietSelection() {
  const navigate = useNavigate();
  const { userProfile, currentDiet, selectDiet } = useApp();
  const [selectedDiet, setSelectedDiet] = useState<DietType | null>(currentDiet?.type || null);
  const [recommendedDiet, setRecommendedDiet] = useState<DietType | null>(null);
  const [recommendedReason, setRecommendedReason] = useState('');
  const [changePolicy, setChangePolicy] = useState<{
    changesMade: number;
    freeChangesRemaining: number;
    penaltyStartsAfter: number;
    penaltyPoints: number;
  } | null>(null);
  const [planIdsByType, setPlanIdsByType] = useState<Partial<Record<DietType, string>>>({});
  const [isLoadingPlans, setIsLoadingPlans] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showAllDiets, setShowAllDiets] = useState(false);

  useEffect(() => {
    const loadPlans = async () => {
      if (!userProfile) {
        setIsLoadingPlans(false);
        return;
      }

      try {
        const response = await api.diets.getOptions();
        const mappedPlans: Partial<Record<DietType, string>> = {};

        response.options.forEach((option) => {
          mappedPlans[option.type] = option.id ?? '';
        });

        setPlanIdsByType(mappedPlans);
        setRecommendedDiet(response.recommendedStrategy);
        setRecommendedReason(response.recommendedReason);
        setChangePolicy(response.changePolicy);

        if (response.selectedPlanId) {
          const current = response.options.find((option) => option.id === response.selectedPlanId);
          setSelectedDiet(current?.type ?? selectedDiet);
          setShowAllDiets(true);
        } else {
          setSelectedDiet(response.recommendedStrategy);
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Nao foi possivel carregar as dietas.');
      } finally {
        setIsLoadingPlans(false);
      }
    };

    void loadPlans();
  }, [userProfile]);

  if (!userProfile) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Complete o onboarding primeiro</p>
        </div>
      </div>
    );
  }

  if (isLoadingPlans) {
    return (
      <div className="p-8">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Carregando suas opcoes de dieta...</p>
        </div>
      </div>
    );
  }

  const bmr = calculateBMR(
    userProfile.weight,
    userProfile.height,
    userProfile.age,
    userProfile.gender
  );
  const tdee = calculateTDEE(bmr, userProfile.activityLevel);

  const diets = {
    conservative: {
      type: 'conservative' as DietType,
      title: 'Conservadora',
      description: 'Déficit calórico leve',
      strategy: 'Perda de peso gradual e sustentável com mínima perda de massa muscular. Ideal para quem busca resultados de longo prazo sem grandes restrições.',
      icon: '🐢',
      macros: calculateDietMacros(tdee, userProfile.weight, 'conservative')
    },
    moderate: {
      type: 'moderate' as DietType,
      title: 'Moderada',
      description: 'Déficit calórico moderado',
      strategy: 'Equilíbrio entre velocidade de resultados e sustentabilidade. Recomendada para a maioria das pessoas que buscam emagrecimento saudável.',
      icon: '⚖️',
      macros: calculateDietMacros(tdee, userProfile.weight, 'moderate')
    },
    aggressive: {
      type: 'aggressive' as DietType,
      title: 'Agressiva',
      description: 'Déficit calórico acentuado',
      strategy: 'Perda de peso mais rápida com maior déficit calórico. Requer disciplina e pode ser mais desafiadora de manter a longo prazo.',
      icon: '🚀',
      macros: calculateDietMacros(tdee, userProfile.weight, 'aggressive')
    }
  };
  const visibleDiets = showAllDiets
    ? Object.values(diets)
    : Object.values(diets).filter((diet) => diet.type === (recommendedDiet ?? selectedDiet ?? 'moderate'));

  const handleSelectDiet = async (dietType: DietType) => {
    const planId = planIdsByType[dietType];

    if (!planId) {
      toast.error('Esse plano ainda nao foi carregado. Tente novamente em alguns segundos.');
      return;
    }

    setIsSaving(true);

    try {
      const response = await selectDiet(planId);

      if (response.penaltyApplied > 0) {
        toast.success(
          `Dieta atualizada. ${response.penaltyApplied} pontos foram descontados porque voce passou de ${response.penaltyStartsAfter} trocas.`,
        );
      } else if (currentDiet && currentDiet.type !== dietType) {
        toast.success(
          response.freeChangesRemaining > 0
            ? `Dieta atualizada. Voce ainda tem ${response.freeChangesRemaining} troca(s) sem perder pontos.`
            : 'Dieta atualizada com sucesso.',
        );
      } else {
        toast.success('Dieta confirmada com sucesso.');
      }

      navigate('/dashboard', { replace: true });
      return;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel selecionar a dieta.');
      return;
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl mb-1">Sua dieta recomendada</h1>
        <p className="text-muted-foreground">
          Revise a estratégia sugerida com base nas suas respostas e confirme se concorda com ela.
        </p>
      </div>

      {/* Info Card */}
      <Card className="bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <Info className="size-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm mb-1 text-blue-900 dark:text-blue-100">
                Recomendação personalizada
              </h4>
              <p className="text-sm text-blue-700 dark:text-blue-300">
                Seu gasto diário estimado é de <strong>{Math.round(tdee)} kcal</strong>.{' '}
                {recommendedReason || 'Vamos te indicar a estratégia que melhor combina com seu objetivo atual.'}
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300 mt-2">
                {changePolicy
                  ? `Você pode trocar de dieta ${changePolicy.penaltyStartsAfter} vezes sem perder pontos. Depois disso, cada troca desconta ${changePolicy.penaltyPoints} pontos.`
                  : 'Você pode revisar a recomendação antes de confirmar.'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Diet Options */}
      <div className={`grid gap-6 ${showAllDiets ? 'grid-cols-3' : 'grid-cols-1'}`}>
        {visibleDiets.map((diet) => {
          const isSelected = selectedDiet === diet.type;
          const isCurrent = currentDiet?.type === diet.type;
          const isRecommended = recommendedDiet === diet.type;

          return (
            <Card
              key={diet.type}
              className={`cursor-pointer transition-all ${
                isSelected
                  ? 'border-primary shadow-lg'
                  : 'hover:border-primary/50 hover:shadow'
              }`}
              onClick={() => setSelectedDiet(diet.type)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-3xl mb-2">{diet.icon}</div>
                    <CardTitle className="mb-1">{diet.title}</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {diet.description}
                    </p>
                  </div>
                  {isCurrent && (
                    <div className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded">
                      Atual
                    </div>
                  )}
                  {!isCurrent && isRecommended ? (
                    <div className="bg-emerald-600 text-white text-xs px-2 py-1 rounded">
                      Recomendada
                    </div>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="text-3xl mb-1">
                    {diet.macros.calories}
                  </div>
                  <p className="text-sm text-muted-foreground">kcal/dia</p>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Proteína</span>
                    <span>{diet.macros.protein}g</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Carboidratos</span>
                    <span>{diet.macros.carbs}g</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Gorduras</span>
                    <span>{diet.macros.fats}g</span>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <p className="text-sm text-muted-foreground">
                    {diet.strategy}
                  </p>
                </div>

                <Button
                  className="w-full"
                  variant={isSelected ? 'default' : 'outline'}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleSelectDiet(diet.type);
                  }}
                  disabled={isCurrent || isSaving}
                >
                  {isCurrent ? (
                    <>
                      <Check className="size-4 mr-2" />
                      Dieta Atual
                    </>
                  ) : isRecommended && isSelected ? (
                    'Concordo com essa dieta'
                  ) : isSelected ? (
                    'Confirmar selecao'
                  ) : (
                    'Selecionar'
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {!showAllDiets ? (
        <Button variant="outline" onClick={() => setShowAllDiets(true)}>
          Ver outras estrategias
        </Button>
      ) : null}

      {/* Additional Info */}
      <Card>
        <CardHeader>
          <CardTitle>Como funciona?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <h4 className="text-sm mb-1">Déficit Calórico</h4>
            <p className="text-sm text-muted-foreground">
              Para perder peso, você precisa consumir menos calorias do que gasta.
              Cada opção representa um nível diferente de restrição calórica.
            </p>
          </div>
          <div>
            <h4 className="text-sm mb-1">Distribuição de Macronutrientes</h4>
            <p className="text-sm text-muted-foreground">
              As proteínas são mantidas altas (2g por kg de peso corporal) para
              preservar massa muscular. Gorduras representam 25% das calorias, e o
              restante vem de carboidratos.
            </p>
          </div>
          <div>
            <h4 className="text-sm mb-1">Ajustes</h4>
            <p className="text-sm text-muted-foreground">
              Recomendamos avaliar os resultados por 2-4 semanas antes de mudar.
              As 3 primeiras trocas nao tiram pontos; depois disso, cada nova troca gera desconto.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
