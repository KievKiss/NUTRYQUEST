import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Card, CardContent } from '../../components/ui/card';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group';
import { Checkbox } from '../../components/ui/checkbox';
import { Progress } from '../../components/ui/progress';
import { OnboardingData, Goal, Gender, ActivityLevel } from '../../types';
import { useApp } from '../../context/AppContext';
import { calculateBMR, calculateTDEE, calculateDietMacros, GOAL_INFO, ACTIVITY_LEVELS } from '../../utils/data';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';

const TOTAL_STEPS = 7;

export function Onboarding() {
  const navigate = useNavigate();
  const { completeOnboarding } = useApp();
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<OnboardingData>({
    meals: [
      { name: 'Cafe da Manha', time: '08:00' },
      { name: 'Almoco', time: '12:00' },
      { name: 'Jantar', time: '19:00' }
    ]
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const user = {} as Record<string, never>;
  const setUserProfile = (_value: unknown) => undefined;
  const setCurrentDiet = (_value: unknown) => undefined;
  const setDailyProgress = (_value: unknown) => undefined;

  const progress = (currentStep / TOTAL_STEPS) * 100;

  const handleNext = () => {
    if (currentStep < TOTAL_STEPS) {
      setCurrentStep(currentStep + 1);
    } else {
      void handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = async () => {
    if (!data.physicalData || !data.goal || !data.activityLevel) return;

    setIsSubmitting(true);

    try {
      await completeOnboarding({
        age: data.physicalData.age,
        gender: data.physicalData.gender,
        weightKg: data.physicalData.weight,
        heightCm: data.physicalData.height,
        goal: data.goal,
        activityLevel: data.activityLevel,
        restrictions: data.restrictions || [],
        preferences: data.preferences || [],
        meals:
          data.meals?.filter((meal) => meal.name.trim().length > 0 && meal.time.trim().length > 0) || [],
      });

      toast.success('Onboarding concluido. Agora escolha sua dieta.');
      navigate('/diet', { replace: true });
      return;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nao foi possivel concluir o onboarding.');
      return;
    } finally {
      setIsSubmitting(false);
    }

    if (!data.physicalData || !data.goal || !data.activityLevel || !user) return;

    const bmr = calculateBMR(
      data.physicalData.weight,
      data.physicalData.height,
      data.physicalData.age,
      data.physicalData.gender
    );
    const tdee = calculateTDEE(bmr, data.activityLevel);
    const macros = calculateDietMacros(tdee, data.physicalData.weight, 'moderate');

    const profile = {
      ...user,
      ...data.physicalData,
      goal: data.goal,
      activityLevel: data.activityLevel,
      restrictions: data.restrictions || [],
      preferences: data.preferences || []
    };

    setUserProfile(profile);
    setCurrentDiet({
      type: 'moderate',
      dailyCalories: macros.calories,
      macros: {
        protein: macros.protein,
        carbs: macros.carbs,
        fats: macros.fats,
        calories: macros.calories
      },
      description: 'Dieta Moderada',
      strategy: 'Déficit calórico moderado para resultados sustentáveis'
    });

    setDailyProgress({
      date: new Date().toISOString(),
      consumedCalories: 0,
      targetCalories: macros.calories,
      macros: { protein: 0, carbs: 0, fats: 0, calories: 0 },
      targetMacros: {
        protein: macros.protein,
        carbs: macros.carbs,
        fats: macros.fats,
        calories: macros.calories
      },
      score: 0,
      mealsCompleted: 0,
      totalMeals: data.meals?.length || 3
    });

    completeOnboarding();
    navigate('/dashboard');
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return data.physicalData?.age && data.physicalData?.gender;
      case 2:
        return data.physicalData?.weight && data.physicalData?.height;
      case 3:
        return data.goal;
      case 4:
        return data.activityLevel;
      case 5:
        return true;
      case 6:
        return true;
      case 7:
        return (
          Boolean(data.meals) &&
          data.meals!.length >= 3 &&
          data.meals!.every((meal) => meal.name.trim().length > 0 && meal.time.trim().length > 0)
        );
      default:
        return false;
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-2xl">
        <CardContent className="pt-6">
          <div className="mb-8">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-2xl">Configuração Inicial</h2>
              <span className="text-sm text-muted-foreground">
                Passo {currentStep} de {TOTAL_STEPS}
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          <div className="min-h-[400px]">
            {currentStep === 1 && (
              <StepPersonalInfo
                data={data}
                onChange={(physicalData) =>
                  setData({ ...data, physicalData: { ...data.physicalData, ...physicalData } })
                }
              />
            )}
            {currentStep === 2 && (
              <StepPhysicalData
                data={data}
                onChange={(physicalData) =>
                  setData({ ...data, physicalData: { ...data.physicalData, ...physicalData } })
                }
              />
            )}
            {currentStep === 3 && (
              <StepGoal
                data={data}
                onChange={(goal) => setData({ ...data, goal })}
              />
            )}
            {currentStep === 4 && (
              <StepActivityLevel
                data={data}
                onChange={(activityLevel) => setData({ ...data, activityLevel })}
              />
            )}
            {currentStep === 5 && (
              <StepPreferences
                data={data}
                onChange={(preferences) => setData({ ...data, preferences })}
              />
            )}
            {currentStep === 6 && (
              <StepRestrictions
                data={data}
                onChange={(restrictions) => setData({ ...data, restrictions })}
              />
            )}
            {currentStep === 7 && (
              <StepMeals
                data={data}
                onChange={(meals) => setData({ ...data, meals })}
              />
            )}
          </div>

          <div className="flex justify-between mt-8">
            <Button
              variant="outline"
              onClick={handleBack}
              disabled={currentStep === 1}
            >
              <ChevronLeft className="size-4 mr-2" />
              Voltar
            </Button>
            <Button onClick={handleNext} disabled={!canProceed() || isSubmitting}>
              {currentStep === TOTAL_STEPS ? 'Concluir' : 'Próximo'}
              {currentStep !== TOTAL_STEPS && <ChevronRight className="size-4 ml-2" />}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StepPersonalInfo({
  data,
  onChange
}: {
  data: OnboardingData;
  onChange: (data: Partial<OnboardingData['physicalData']>) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl mb-2">Informações Básicas</h3>
        <p className="text-sm text-muted-foreground">
          Vamos começar com algumas informações sobre você
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="age">Idade</Label>
          <Input
            id="age"
            type="number"
            placeholder="25"
            value={data.physicalData?.age || ''}
            onChange={(e) => onChange({ age: parseInt(e.target.value) })}
          />
        </div>

        <div className="space-y-2">
          <Label>Gênero</Label>
          <RadioGroup
            value={data.physicalData?.gender}
            onValueChange={(value) => onChange({ gender: value as Gender })}
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="male" id="male" />
              <Label htmlFor="male" className="cursor-pointer">Masculino</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="female" id="female" />
              <Label htmlFor="female" className="cursor-pointer">Feminino</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="other" id="other" />
              <Label htmlFor="other" className="cursor-pointer">Outro</Label>
            </div>
          </RadioGroup>
        </div>
      </div>
    </div>
  );
}

function StepPhysicalData({
  data,
  onChange
}: {
  data: OnboardingData;
  onChange: (data: Partial<OnboardingData['physicalData']>) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl mb-2">Dados Físicos</h3>
        <p className="text-sm text-muted-foreground">
          Essas informações nos ajudam a calcular suas necessidades calóricas
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="weight">Peso atual (kg)</Label>
          <Input
            id="weight"
            type="number"
            step="0.1"
            placeholder="70.5"
            value={data.physicalData?.weight || ''}
            onChange={(e) => onChange({ weight: parseFloat(e.target.value) })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="height">Altura (cm)</Label>
          <Input
            id="height"
            type="number"
            placeholder="175"
            value={data.physicalData?.height || ''}
            onChange={(e) => onChange({ height: parseInt(e.target.value) })}
          />
        </div>
      </div>
    </div>
  );
}

function StepGoal({
  data,
  onChange
}: {
  data: OnboardingData;
  onChange: (goal: Goal) => void;
}) {
  const goals: Goal[] = ['weight_loss', 'muscle_gain', 'definition', 'recomposition'];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl mb-2">Qual é seu objetivo?</h3>
        <p className="text-sm text-muted-foreground">
          Escolha o objetivo que melhor se alinha com suas metas
        </p>
      </div>

      <RadioGroup value={data.goal} onValueChange={(value) => onChange(value as Goal)}>
        <div className="space-y-3">
          {goals.map((goal) => (
            <div
              key={goal}
              className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                data.goal === goal ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
              }`}
              onClick={() => onChange(goal)}
            >
              <div className="flex items-start space-x-3">
                <RadioGroupItem value={goal} id={goal} />
                <div className="flex-1">
                  <Label htmlFor={goal} className="cursor-pointer text-base">
                    {GOAL_INFO[goal].icon} {GOAL_INFO[goal].title}
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {GOAL_INFO[goal].description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </RadioGroup>
    </div>
  );
}

function StepActivityLevel({
  data,
  onChange
}: {
  data: OnboardingData;
  onChange: (level: ActivityLevel) => void;
}) {
  const levels: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'active', 'very_active'];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl mb-2">Nível de Atividade Física</h3>
        <p className="text-sm text-muted-foreground">
          Isso nos ajuda a calcular seu gasto energético total
        </p>
      </div>

      <RadioGroup value={data.activityLevel} onValueChange={(value) => onChange(value as ActivityLevel)}>
        <div className="space-y-3">
          {levels.map((level) => (
            <div
              key={level}
              className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                data.activityLevel === level ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
              }`}
              onClick={() => onChange(level)}
            >
              <div className="flex items-start space-x-3">
                <RadioGroupItem value={level} id={level} />
                <div className="flex-1">
                  <Label htmlFor={level} className="cursor-pointer text-base">
                    {ACTIVITY_LEVELS[level].title}
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {ACTIVITY_LEVELS[level].description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </RadioGroup>
    </div>
  );
}

function StepPreferences({
  data,
  onChange
}: {
  data: OnboardingData;
  onChange: (preferences: string[]) => void;
}) {
  const options = [
    'Orgânicos',
    'Vegetarianos',
    'Veganos',
    'Low Carb',
    'Alta Proteína',
    'Mediterrânea',
    'Sem Glúten',
    'Paleo'
  ];

  const selectedPreferences = data.preferences || [];
  const hasNoPreference = selectedPreferences.length === 0;

  const handleToggle = (option: string) => {
    if (selectedPreferences.includes(option)) {
      onChange(selectedPreferences.filter((preference) => preference !== option));
    } else {
      onChange([...selectedPreferences, option]);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl mb-2">Preferências Alimentares</h3>
        <p className="text-sm text-muted-foreground">
          Selecione suas preferências (opcional)
        </p>
      </div>

      <div
        className={`flex items-center space-x-2 border rounded-lg p-3 cursor-pointer ${
          hasNoPreference ? 'border-primary bg-primary/5' : 'hover:bg-accent'
        }`}
        onClick={() => onChange([])}
      >
        <Checkbox
          id="no-preference"
          checked={hasNoPreference}
          onCheckedChange={() => onChange([])}
        />
        <Label htmlFor="no-preference" className="cursor-pointer">
          Nao tenho preferencia
        </Label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {options.map((option) => (
          <div
            key={option}
            className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:bg-accent"
            onClick={() => handleToggle(option)}
          >
            <Checkbox
              id={option}
              checked={selectedPreferences.includes(option)}
              onCheckedChange={() => handleToggle(option)}
            />
            <Label htmlFor={option} className="cursor-pointer">
              {option}
            </Label>
          </div>
        ))}
      </div>
    </div>
  );
}

function StepRestrictions({
  data,
  onChange
}: {
  data: OnboardingData;
  onChange: (restrictions: string[]) => void;
}) {
  const options = [
    'Lactose',
    'Glúten',
    'Frutos do Mar',
    'Amendoim',
    'Soja',
    'Ovos',
    'Oleaginosas',
    'Peixe'
  ];

  const selectedRestrictions = data.restrictions || [];
  const knownRestrictions = selectedRestrictions.filter((restriction) => options.includes(restriction));
  const customRestriction = selectedRestrictions.find((restriction) => !options.includes(restriction)) || '';
  const hasNoRestrictions = selectedRestrictions.length === 0;

  const handleToggle = (option: string) => {
    if (knownRestrictions.includes(option)) {
      onChange([
        ...knownRestrictions.filter((restriction) => restriction !== option),
        ...(customRestriction ? [customRestriction] : []),
      ]);
    } else {
      onChange([...knownRestrictions, option, ...(customRestriction ? [customRestriction] : [])]);
    }
  };

  const handleCustomRestrictionChange = (value: string) => {
    const normalizedValue = value.trim();
    onChange([...knownRestrictions, ...(normalizedValue ? [normalizedValue] : [])]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl mb-2">Restrições Alimentares</h3>
        <p className="text-sm text-muted-foreground">
          Selecione suas restrições ou alergias (opcional)
        </p>
      </div>

      <div
        className={`flex items-center space-x-2 border rounded-lg p-3 cursor-pointer ${
          hasNoRestrictions ? 'border-primary bg-primary/5' : 'hover:bg-accent'
        }`}
        onClick={() => onChange([])}
      >
        <Checkbox
          id="no-restrictions"
          checked={hasNoRestrictions}
          onCheckedChange={() => onChange([])}
        />
        <Label htmlFor="no-restrictions" className="cursor-pointer">
          Nao tenho restricoes alimentares
        </Label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {options.map((option) => (
          <div
            key={option}
            className="flex items-center space-x-2 border rounded-lg p-3 cursor-pointer hover:bg-accent"
            onClick={() => handleToggle(option)}
          >
            <Checkbox
              id={option}
              checked={knownRestrictions.includes(option)}
              onCheckedChange={() => handleToggle(option)}
            />
            <Label htmlFor={option} className="cursor-pointer">
              {option}
            </Label>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="otherRestriction">Outro</Label>
        <Input
          id="otherRestriction"
          placeholder="Descreva outra restricao alimentar"
          value={customRestriction}
          onChange={(event) => handleCustomRestrictionChange(event.target.value)}
        />
      </div>
    </div>
  );
}

function StepMeals({
  data,
  onChange
}: {
  data: OnboardingData;
  onChange: (meals: Array<{ name: string; time: string }>) => void;
}) {
  const [meals, setMeals] = useState(
    data.meals || [
      { name: 'Café da Manhã', time: '08:00' },
      { name: 'Almoço', time: '12:00' },
      { name: 'Jantar', time: '19:00' }
    ]
  );

  const handleMealChange = (index: number, field: 'name' | 'time', value: string) => {
    const updated = [...meals];
    updated[index] = { ...updated[index], [field]: value };
    setMeals(updated);
    onChange(updated);
  };

  const addMeal = () => {
    const updated = [...meals, { name: '', time: '15:00' }];
    setMeals(updated);
    onChange(updated);
  };

  const removeMeal = (index: number) => {
    if (meals.length > 3) {
      const updated = meals.filter((_, i) => i !== index);
      setMeals(updated);
      onChange(updated);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl mb-2">Configure suas Refeições</h3>
        <p className="text-sm text-muted-foreground">
          Defina o nome e horário de cada refeição (mínimo 3)
        </p>
      </div>

      <div className="space-y-3">
        {meals.map((meal, index) => (
          <div key={index} className="flex gap-3">
            <div className="flex-1">
              <Input
                placeholder="Nome da refeição"
                value={meal.name}
                onChange={(e) => handleMealChange(index, 'name', e.target.value)}
              />
            </div>
            <div className="w-32">
              <Input
                type="time"
                value={meal.time}
                onChange={(e) => handleMealChange(index, 'time', e.target.value)}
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
    </div>
  );
}
