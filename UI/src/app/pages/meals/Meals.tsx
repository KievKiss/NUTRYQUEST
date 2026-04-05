import React, { useEffect, useMemo, useState } from 'react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';
import { Food, Meal } from '../../types';
import { Clock, Copy, Heart, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

type SearchFood = Food & { externalId?: string | null };
type NutritionPreview = Awaited<ReturnType<typeof api.foods.nutrition>>;
type ManualFoodFormState = {
  name: string;
  brand: string;
  servingDescription: string;
  servingGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  notes: string;
};

const MANUAL_FOOD_INITIAL_STATE: ManualFoodFormState = {
  name: '',
  brand: '',
  servingDescription: '1 porcao',
  servingGrams: 100,
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fiber: 0,
  sugar: 0,
  sodium: 0,
  notes: '',
};

function normalizeSearchFood(item: {
  id: string;
  externalId?: string | null;
  source?: string;
  name: string;
  description?: string | null;
  brand?: string | null;
  image?: string | null;
  aliases?: string[];
  servingSize?: number;
  servingUnit?: string;
  portions?: Array<{ id: string; description: string; gramWeight: number }>;
  defaultPortion?: { description: string; gramWeight: number };
  macros?: { protein?: number; carbs?: number; fats?: number; fat?: number; calories?: number };
}) {
  const portions = item.portions ?? [];
  const defaultPortion = item.defaultPortion
    ? [
        {
          id: `default-portion-${item.id}`,
          description: item.defaultPortion.description,
          gramWeight: item.defaultPortion.gramWeight,
        },
      ]
    : [];

  return {
    id: item.id,
    externalId: item.externalId ?? null,
    source: item.source,
    name: item.name,
    description: item.description ?? null,
    brand: item.brand ?? undefined,
    image: item.image ?? null,
    aliases: item.aliases ?? [],
    servingSize: item.servingSize ?? item.defaultPortion?.gramWeight ?? 100,
    servingUnit: item.servingUnit ?? 'g',
    portions: portions.length > 0 ? portions : defaultPortion,
    macros: {
      protein: item.macros?.protein ?? 0,
      carbs: item.macros?.carbs ?? 0,
      fats: item.macros?.fats ?? item.macros?.fat ?? 0,
      calories: item.macros?.calories ?? 0,
    },
  } satisfies SearchFood;
}

function mergeSearchResults(userFoods: SearchFood[], externalFoods: SearchFood[]) {
  const uniqueItems = new Map<string, SearchFood>();

  for (const item of [...userFoods, ...externalFoods]) {
    const key = `${item.source ?? 'unknown'}:${item.externalId ?? item.id}`;

    if (!uniqueItems.has(key)) {
      uniqueItems.set(key, item);
    }
  }

  return Array.from(uniqueItems.values());
}

function formatSourceLabel(source?: string) {
  if (source === 'user') {
    return 'Meu alimento';
  }

  return 'Open Food Facts';
}

function getMealTotals(meal: Meal) {
  return meal.foods.reduce(
    (accumulator, food) => ({
      calories: accumulator.calories + food.macros.calories,
      protein: accumulator.protein + food.macros.protein,
      carbs: accumulator.carbs + food.macros.carbs,
      fats: accumulator.fats + food.macros.fats,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 },
  );
}

export function Meals() {
  const { meals, refreshAppData } = useApp();
  const [selectedMealId, setSelectedMealId] = useState<string | null>(null);
  const [showAddFood, setShowAddFood] = useState(false);
  const [isMutating, setIsMutating] = useState(false);

  const selectedMeal = meals.find((meal) => meal.id === selectedMealId) ?? null;

  const buildExistingItemPayload = (food: Meal['foods'][number]) => ({
    ...(food.foodId ? { foodId: food.foodId } : {}),
    ...(food.externalFoodId ? { externalFoodId: food.externalFoodId } : {}),
    quantity: food.quantity,
    unit: food.unit,
  });

  const openMealDetail = (meal: Meal) => {
    setSelectedMealId(meal.id);
  };

  const closeMealDetail = () => {
    setSelectedMealId(null);
    setShowAddFood(false);
  };

  const addFoodToMeal = async (food: SearchFood, quantity: number) => {
    if (!selectedMeal) {
      return;
    }

    const nextItem = {
      ...(food.externalId ? { externalFoodId: food.externalId } : { foodId: food.id }),
      quantity,
      unit: food.servingUnit,
    };

    setIsMutating(true);

    try {
      if (selectedMeal.mealLogId) {
        await api.meals.update(selectedMeal.mealLogId, {
          mealTemplateId: selectedMeal.id,
          items: [...selectedMeal.foods.map(buildExistingItemPayload), nextItem],
        });
      } else {
        await api.meals.create({
          mealTemplateId: selectedMeal.id,
          items: [nextItem],
        });
      }

      await refreshAppData();
      setShowAddFood(false);
      toast.success('Alimento adicionado com sucesso.');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Nao foi possivel adicionar o alimento.',
      );
    } finally {
      setIsMutating(false);
    }
  };

  const removeFoodFromMeal = async (mealItemId: string) => {
    setIsMutating(true);

    try {
      await api.meals.deleteItem(mealItemId);
      await refreshAppData();
      toast.success('Alimento removido com sucesso.');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Nao foi possivel remover o alimento.',
      );
    } finally {
      setIsMutating(false);
    }
  };

  const duplicateMeal = async (meal: Meal) => {
    if (!meal.mealLogId) {
      toast.error('Registre ao menos um alimento para duplicar esta refeicao.');
      return;
    }

    setIsMutating(true);

    try {
      await api.meals.duplicate(meal.mealLogId);
      await refreshAppData();
      toast.success('Refeicao duplicada com sucesso.');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Nao foi possivel duplicar a refeicao.',
      );
    } finally {
      setIsMutating(false);
    }
  };

  const favoriteMeal = async (meal: Meal) => {
    if (!meal.mealLogId) {
      toast.error('Registre ao menos um alimento antes de favoritar.');
      return;
    }

    setIsMutating(true);

    try {
      await api.meals.favorite(meal.mealLogId);
      toast.success('Refeicao salva nos favoritos.');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Nao foi possivel favoritar a refeicao.',
      );
    } finally {
      setIsMutating(false);
    }
  };

  const deleteMealLog = async () => {
    if (!selectedMeal?.mealLogId) {
      return;
    }

    setIsMutating(true);

    try {
      await api.meals.delete(selectedMeal.mealLogId);
      await refreshAppData();
      closeMealDetail();
      toast.success('Refeicao limpa com sucesso.');
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Nao foi possivel limpar a refeicao.',
      );
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <>
      <div className="space-y-6 p-8">
        <div>
          <h1 className="mb-1 text-3xl">Refeicoes</h1>
          <p className="text-muted-foreground">
            Registre suas refeicoes com busca em tempo real no Open Food Facts ou cadastre
            alimentos manuais.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {meals.map((meal) => {
            const totals = getMealTotals(meal);
            const hasFood = meal.foods.length > 0;

            return (
              <Card
                key={meal.id}
                className="cursor-pointer transition-colors hover:border-primary"
                onClick={() => openMealDetail(meal)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <CardTitle className="mb-1">{meal.name}</CardTitle>
                      <div className="text-muted-foreground flex items-center gap-1 text-sm">
                        <Clock className="size-3" />
                        {meal.scheduledTime}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={isMutating}
                        onClick={(event) => {
                          event.stopPropagation();
                          void favoriteMeal(meal);
                        }}
                      >
                        <Heart className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={!hasFood || isMutating}
                        onClick={(event) => {
                          event.stopPropagation();
                          void duplicateMeal(meal);
                        }}
                      >
                        <Copy className="size-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {hasFood ? (
                    <div className="space-y-2">
                      <div className="text-2xl">{Math.round(totals.calories)} kcal</div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="text-muted-foreground">Proteina</div>
                          <div>{totals.protein.toFixed(1)}g</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Carbs</div>
                          <div>{totals.carbs.toFixed(1)}g</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Gordura</div>
                          <div>{totals.fats.toFixed(1)}g</div>
                        </div>
                      </div>
                      <div className="text-muted-foreground text-sm">
                        {meal.foods.length} {meal.foods.length === 1 ? 'item' : 'itens'}
                      </div>
                    </div>
                  ) : (
                    <div className="py-4 text-center">
                      <p className="text-muted-foreground mb-3 text-sm">
                        Nenhum alimento registrado ainda.
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(event) => {
                          event.stopPropagation();
                          openMealDetail(meal);
                          setShowAddFood(true);
                        }}
                      >
                        <Plus className="mr-2 size-4" />
                        Adicionar
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {selectedMeal ? (
        <Dialog open={Boolean(selectedMeal)} onOpenChange={closeMealDetail}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedMeal.name}</DialogTitle>
              <DialogDescription>
                Gerencie os alimentos dessa refeicao e ajuste as quantidades.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {selectedMeal.foods.length === 0 ? (
                <div className="text-muted-foreground py-8 text-center">
                  <p className="mb-4">Nenhum alimento adicionado ainda.</p>
                  <Button onClick={() => setShowAddFood(true)}>
                    <Plus className="mr-2 size-4" />
                    Adicionar alimento
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {selectedMeal.foods.map((food) => (
                      <div
                        key={food.id}
                        className="flex items-center justify-between rounded-lg border p-3"
                      >
                        <div className="flex-1">
                          <div className="mb-1">{food.name}</div>
                          <div className="text-muted-foreground text-sm">
                            {food.quantity}
                            {food.unit} | {Math.round(food.macros.calories)} kcal
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right text-sm">
                            <div>P: {food.macros.protein.toFixed(1)}g</div>
                            <div>C: {food.macros.carbs.toFixed(1)}g</div>
                            <div>G: {food.macros.fats.toFixed(1)}g</div>
                          </div>
                          <Button
                            size="icon"
                            variant="ghost"
                            disabled={isMutating}
                            onClick={() => void removeFoodFromMeal(food.id)}
                          >
                            <Trash2 className="text-destructive size-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t pt-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h4>Total da refeicao</h4>
                      <div className="text-2xl">
                        {Math.round(getMealTotals(selectedMeal).calories)} kcal
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <div className="text-muted-foreground">Proteina</div>
                        <div className="text-lg">
                          {getMealTotals(selectedMeal).protein.toFixed(1)}g
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Carboidratos</div>
                        <div className="text-lg">
                          {getMealTotals(selectedMeal).carbs.toFixed(1)}g
                        </div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Gorduras</div>
                        <div className="text-lg">
                          {getMealTotals(selectedMeal).fats.toFixed(1)}g
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Button className="w-full" onClick={() => setShowAddFood(true)}>
                      <Plus className="mr-2 size-4" />
                      Adicionar mais alimentos
                    </Button>
                    <Button
                      variant="outline"
                      disabled={isMutating}
                      onClick={() => void deleteMealLog()}
                    >
                      Limpar refeicao
                    </Button>
                  </div>
                </>
              )}
            </div>
          </DialogContent>
        </Dialog>
      ) : null}

      {showAddFood && selectedMeal ? (
        <FoodSearchDialog
          open={showAddFood}
          isSaving={isMutating}
          onAddFood={addFoodToMeal}
          onClose={() => setShowAddFood(false)}
        />
      ) : null}
    </>
  );
}

function FoodSearchDialog({
  open,
  onClose,
  onAddFood,
  isSaving,
}: {
  open: boolean;
  onClose: () => void;
  onAddFood: (food: SearchFood, quantity: number) => Promise<void>;
  isSaving: boolean;
}) {
  const [mode, setMode] = useState<'search' | 'manual'>('search');
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<SearchFood[]>([]);
  const [selectedFood, setSelectedFood] = useState<SearchFood | null>(null);
  const [quantity, setQuantity] = useState(100);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingNutrition, setIsLoadingNutrition] = useState(false);
  const [isCreatingUserFood, setIsCreatingUserFood] = useState(false);
  const [nutritionPreview, setNutritionPreview] = useState<NutritionPreview | null>(null);
  const [manualForm, setManualForm] = useState<ManualFoodFormState>(MANUAL_FOOD_INITIAL_STATE);

  const selectedPortions = useMemo(() => selectedFood?.portions ?? [], [selectedFood]);

  const resetState = () => {
    setMode('search');
    setSearch('');
    setResults([]);
    setSelectedFood(null);
    setQuantity(100);
    setIsLoading(false);
    setIsLoadingNutrition(false);
    setIsCreatingUserFood(false);
    setNutritionPreview(null);
    setManualForm(MANUAL_FOOD_INITIAL_STATE);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const updateManualTextField = (
    field: keyof Pick<ManualFoodFormState, 'name' | 'brand' | 'servingDescription' | 'notes'>,
    value: string,
  ) => {
    setManualForm((current) => ({ ...current, [field]: value }));
  };

  const updateManualNumberField = (
    field: keyof Pick<
      ManualFoodFormState,
      'servingGrams' | 'calories' | 'protein' | 'carbs' | 'fat' | 'fiber' | 'sugar' | 'sodium'
    >,
    value: string,
  ) => {
    const parsed = Number(value);
    setManualForm((current) => ({
      ...current,
      [field]: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
    }));
  };

  useEffect(() => {
    if (!open || mode !== 'search') {
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      setIsLoading(true);

      try {
        const [userFoodsResponse, externalFoodsResponse] = await Promise.all([
          api.userFoods.list(search, 8),
          search.trim()
            ? api.foods.search(search, 18)
            : Promise.resolve({ items: [], total: 0, page: 1, pageSize: 18 }),
        ]);

        const mergedResults = mergeSearchResults(
          userFoodsResponse.items.map((item) => normalizeSearchFood(item)),
          externalFoodsResponse.items.map((item) => normalizeSearchFood(item)),
        );

        setResults(mergedResults);
        setSelectedFood((current) => {
          if (!current) {
            return mergedResults[0] ?? null;
          }

          return (
            mergedResults.find(
              (item) =>
                item.id === current.id &&
                (item.externalId ?? null) === (current.externalId ?? null),
            ) ?? mergedResults[0] ?? null
          );
        });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Nao foi possivel buscar alimentos.');
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [mode, open, search]);

  useEffect(() => {
    if (!selectedFood) {
      return;
    }

    setQuantity(selectedFood.portions?.[0]?.gramWeight ?? selectedFood.servingSize);
  }, [selectedFood]);

  useEffect(() => {
    if (!open || mode !== 'search' || !selectedFood || quantity <= 0) {
      setNutritionPreview(null);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      setIsLoadingNutrition(true);

      try {
        const preview = await api.foods.nutrition(selectedFood.externalId ?? selectedFood.id, quantity);
        setNutritionPreview(preview);
      } catch {
        setNutritionPreview(null);
      } finally {
        setIsLoadingNutrition(false);
      }
    }, 150);

    return () => window.clearTimeout(timeoutId);
  }, [mode, open, quantity, selectedFood]);

  const handleAddFood = async () => {
    if (!selectedFood) {
      return;
    }

    if (quantity <= 0) {
      toast.error('Informe uma quantidade valida.');
      return;
    }

    await onAddFood(selectedFood, quantity);
  };

  const handleCreateManualFood = async () => {
    if (!manualForm.name.trim()) {
      toast.error('Informe o nome do alimento.');
      return;
    }

    if (!manualForm.servingDescription.trim()) {
      toast.error('Informe a descricao da porcao.');
      return;
    }

    if (manualForm.servingGrams <= 0) {
      toast.error('Informe um peso de porcao valido.');
      return;
    }

    setIsCreatingUserFood(true);

    try {
      const createdFoodResponse = await api.userFoods.create({
        name: manualForm.name.trim(),
        brand: manualForm.brand.trim() || undefined,
        servingDescription: manualForm.servingDescription.trim(),
        servingGrams: manualForm.servingGrams,
        calories: manualForm.calories,
        protein: manualForm.protein,
        carbs: manualForm.carbs,
        fat: manualForm.fat,
        fiber: manualForm.fiber > 0 ? manualForm.fiber : undefined,
        sugar: manualForm.sugar > 0 ? manualForm.sugar : undefined,
        sodium: manualForm.sodium > 0 ? manualForm.sodium : undefined,
        notes: manualForm.notes.trim() || undefined,
      });

      const createdFood = normalizeSearchFood(createdFoodResponse as SearchFood);
      setResults((current) => mergeSearchResults([createdFood], current));
      setSelectedFood(createdFood);
      setSearch(createdFood.name);
      setMode('search');
      await onAddFood(createdFood, createdFood.servingSize);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Nao foi possivel salvar o alimento manual.',
      );
    } finally {
      setIsCreatingUserFood(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => (!nextOpen ? handleClose() : undefined)}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === 'search' ? 'Buscar alimento' : 'Cadastrar alimento manual'}
          </DialogTitle>
          <DialogDescription>
            Use a busca no Open Food Facts ou salve um alimento manual para sua conta.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={mode === 'search' ? 'default' : 'outline'}
              onClick={() => setMode('search')}
            >
              Buscar na API
            </Button>
            <Button
              type="button"
              variant={mode === 'manual' ? 'default' : 'outline'}
              onClick={() => setMode('manual')}
            >
              Cadastrar manual
            </Button>
          </div>

          {mode === 'search' ? (
            <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="food-search">Buscar por nome</Label>
                  <div className="relative">
                    <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                      id="food-search"
                      value={search}
                      className="pl-9"
                      placeholder="Ex.: arroz, whey, iogurte, nutella"
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4>Resultados</h4>
                    <span className="text-muted-foreground text-xs">
                      {isLoading ? 'Buscando...' : `${results.length} encontrados`}
                    </span>
                  </div>

                  <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                    {!isLoading && results.length === 0 ? (
                      <div className="rounded-lg border border-dashed p-4 text-sm">
                        <p className="mb-2">Nenhum alimento encontrado para essa busca.</p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setMode('manual')}
                        >
                          Cadastrar manualmente
                        </Button>
                      </div>
                    ) : null}

                    {results.map((item) => {
                      const isSelected =
                        selectedFood?.id === item.id &&
                        (selectedFood?.externalId ?? null) === (item.externalId ?? null);

                      return (
                        <button
                          key={`${item.source ?? 'unknown'}:${item.externalId ?? item.id}`}
                          type="button"
                          className={`w-full rounded-lg border p-3 text-left transition-colors ${
                            isSelected ? 'border-primary bg-primary/5' : 'hover:border-primary/50'
                          }`}
                          onClick={() => setSelectedFood(item)}
                        >
                          <div className="flex items-start gap-3">
                            {item.image ? (
                              <img
                                alt={item.name}
                                className="size-14 rounded-md border object-cover"
                                src={item.image}
                              />
                            ) : (
                              <div className="bg-muted text-muted-foreground flex size-14 items-center justify-center rounded-md border text-xs">
                                sem imagem
                              </div>
                            )}

                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="truncate">{item.name}</div>
                                <Badge variant={item.source === 'user' ? 'secondary' : 'outline'}>
                                  {formatSourceLabel(item.source)}
                                </Badge>
                              </div>
                              {item.brand ? (
                                <div className="text-muted-foreground text-sm">{item.brand}</div>
                              ) : null}
                              {item.description ? (
                                <div className="text-muted-foreground line-clamp-2 text-xs">
                                  {item.description}
                                </div>
                              ) : null}
                              <div className="grid grid-cols-4 gap-2 text-xs">
                                <div>
                                  <div className="text-muted-foreground">kcal</div>
                                  <div>{Math.round(item.macros.calories)}</div>
                                </div>
                                <div>
                                  <div className="text-muted-foreground">P</div>
                                  <div>{item.macros.protein.toFixed(1)}g</div>
                                </div>
                                <div>
                                  <div className="text-muted-foreground">C</div>
                                  <div>{item.macros.carbs.toFixed(1)}g</div>
                                </div>
                                <div>
                                  <div className="text-muted-foreground">G</div>
                                  <div>{item.macros.fats.toFixed(1)}g</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border p-4">
                {selectedFood ? (
                  <>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4>{selectedFood.name}</h4>
                        <Badge variant={selectedFood.source === 'user' ? 'secondary' : 'outline'}>
                          {formatSourceLabel(selectedFood.source)}
                        </Badge>
                      </div>
                      {selectedFood.brand ? (
                        <p className="text-muted-foreground text-sm">{selectedFood.brand}</p>
                      ) : null}
                      {selectedFood.description ? (
                        <p className="text-muted-foreground text-sm">{selectedFood.description}</p>
                      ) : null}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="food-quantity">Quantidade em gramas</Label>
                      <Input
                        id="food-quantity"
                        min={1}
                        step={1}
                        type="number"
                        value={quantity}
                        onChange={(event) => setQuantity(Number(event.target.value))}
                      />
                    </div>

                    {selectedPortions.length > 0 ? (
                      <div className="space-y-2">
                        <div className="text-sm">Porcoes rapidas</div>
                        <div className="flex flex-wrap gap-2">
                          {selectedPortions.map((portion) => (
                            <Button
                              key={portion.id}
                              size="sm"
                              type="button"
                              variant="outline"
                              onClick={() => setQuantity(portion.gramWeight)}
                            >
                              {portion.description}
                            </Button>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    <div className="space-y-2 rounded-lg border p-3">
                      <div className="flex items-center justify-between">
                        <div>Preview nutricional</div>
                        <span className="text-muted-foreground text-xs">
                          {isLoadingNutrition ? 'Atualizando...' : `${quantity || 0}g`}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="rounded-md bg-muted/40 p-3">
                          <div className="text-muted-foreground text-xs">Calorias</div>
                          <div className="text-xl">
                            {Math.round(nutritionPreview?.proportional.kcal ?? 0)} kcal
                          </div>
                        </div>
                        <div className="rounded-md bg-muted/40 p-3">
                          <div className="text-muted-foreground text-xs">Base</div>
                          <div className="text-xl">
                            {Math.round(
                              nutritionPreview?.per100g.kcal ?? selectedFood.macros.calories,
                            )} kcal
                          </div>
                          <div className="text-muted-foreground text-xs">por 100g</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground text-xs">Proteina</div>
                          <div>{(nutritionPreview?.proportional.protein ?? 0).toFixed(1)}g</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground text-xs">Carboidratos</div>
                          <div>{(nutritionPreview?.proportional.carbs ?? 0).toFixed(1)}g</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground text-xs">Gorduras</div>
                          <div>{(nutritionPreview?.proportional.fat ?? 0).toFixed(1)}g</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground text-xs">Micronutrientes</div>
                          <div>{nutritionPreview?.proportional.micronutrients.length ?? 0}</div>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <Button
                        type="button"
                        disabled={isSaving || quantity <= 0}
                        onClick={() => void handleAddFood()}
                      >
                        <Plus className="mr-2 size-4" />
                        Adicionar a refeicao
                      </Button>
                      <Button type="button" variant="outline" onClick={handleClose}>
                        Cancelar
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="text-muted-foreground flex min-h-[320px] items-center justify-center text-center text-sm">
                    Escolha um alimento para ver o preview nutricional.
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="manual-name">Nome</Label>
                  <Input
                    id="manual-name"
                    value={manualForm.name}
                    onChange={(event) => updateManualTextField('name', event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manual-brand">Marca</Label>
                  <Input
                    id="manual-brand"
                    value={manualForm.brand}
                    onChange={(event) => updateManualTextField('brand', event.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="manual-serving-description">Descricao da porcao</Label>
                  <Input
                    id="manual-serving-description"
                    value={manualForm.servingDescription}
                    onChange={(event) =>
                      updateManualTextField('servingDescription', event.target.value)
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manual-serving-grams">Peso da porcao (g)</Label>
                  <Input
                    id="manual-serving-grams"
                    min={1}
                    step={1}
                    type="number"
                    value={manualForm.servingGrams}
                    onChange={(event) => updateManualNumberField('servingGrams', event.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div className="space-y-2">
                  <Label htmlFor="manual-calories">Calorias</Label>
                  <Input
                    id="manual-calories"
                    min={0}
                    step={0.1}
                    type="number"
                    value={manualForm.calories}
                    onChange={(event) => updateManualNumberField('calories', event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manual-protein">Proteina</Label>
                  <Input
                    id="manual-protein"
                    min={0}
                    step={0.1}
                    type="number"
                    value={manualForm.protein}
                    onChange={(event) => updateManualNumberField('protein', event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manual-carbs">Carboidratos</Label>
                  <Input
                    id="manual-carbs"
                    min={0}
                    step={0.1}
                    type="number"
                    value={manualForm.carbs}
                    onChange={(event) => updateManualNumberField('carbs', event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manual-fat">Gorduras</Label>
                  <Input
                    id="manual-fat"
                    min={0}
                    step={0.1}
                    type="number"
                    value={manualForm.fat}
                    onChange={(event) => updateManualNumberField('fat', event.target.value)}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="manual-fiber">Fibra</Label>
                  <Input
                    id="manual-fiber"
                    min={0}
                    step={0.1}
                    type="number"
                    value={manualForm.fiber}
                    onChange={(event) => updateManualNumberField('fiber', event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manual-sugar">Acucar</Label>
                  <Input
                    id="manual-sugar"
                    min={0}
                    step={0.1}
                    type="number"
                    value={manualForm.sugar}
                    onChange={(event) => updateManualNumberField('sugar', event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="manual-sodium">Sodio (mg)</Label>
                  <Input
                    id="manual-sodium"
                    min={0}
                    step={0.1}
                    type="number"
                    value={manualForm.sodium}
                    onChange={(event) => updateManualNumberField('sodium', event.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="manual-notes">Observacoes</Label>
                <Textarea
                  id="manual-notes"
                  value={manualForm.notes}
                  onChange={(event) => updateManualTextField('notes', event.target.value)}
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <Button
                  type="button"
                  disabled={isCreatingUserFood || isSaving}
                  onClick={() => void handleCreateManualFood()}
                >
                  <Plus className="mr-2 size-4" />
                  Salvar e adicionar
                </Button>
                <Button type="button" variant="outline" onClick={handleClose}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
