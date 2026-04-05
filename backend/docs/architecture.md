# NutryQuest Backend Blueprint

## Como a UI existente se integra ao backend

A UI em `UI/` hoje funciona com estado local e mocks. O backend foi planejado para substituir esses mocks sem recriar telas:

- `AppContext` pode ser hidratado por `GET /users/me/bootstrap`.
- Login, cadastro, recuperação de senha e sessão passam a usar `/auth/*`.
- Onboarding envia um payload único para `/onboarding/complete`.
- A página de dieta lê opções de `/diets/options` e seleciona um plano via `/diets/select`.
- Refeições usam `/meals/today`, `/foods/search`, `/meals/logs`, `/meals/logs/:id/duplicate` e `/meals/favorites`.
- Dashboard, progresso e gamificação consomem `/progress/*` e `/gamification/*`.
- Amigos e ranking consomem `/friends/*` e `/ranking/*`.

## Stack escolhida

- NestJS: módulos claros, DI, guards e crescimento mais previsível para produto.
- TypeScript: contratos consistentes entre domínio, DTOs e Prisma.
- Prisma + PostgreSQL: modelagem forte, migrations e queries seguras.
- JWT com rotação de refresh token: sessão segura para SPA.
- Zod: validação explícita e independente da camada de transporte.
- Docker Compose: sobe API + banco no mesmo repositório.
- USDA FoodData Central: busca nutricional sem IA para o usuário final.

## Arquitetura backend

Módulos:

- `auth`: cadastro, login, refresh, logout, recuperação de senha.
- `users`: perfil autenticado, bootstrap da UI e dados agregados.
- `onboarding`: perfil inicial, preferências, restrições e templates de refeição.
- `diets`: geração e seleção das 3 estratégias de dieta.
- `foods`: integração com API externa de alimentos e cache local.
- `meals`: diário alimentar, duplicação, favoritos e itens.
- `progress`: resumo diário, semanal, mensal e peso.
- `gamification`: score, streak, níveis e conquistas.
- `friends`: solicitações, amizades e remoção.
- `ranking`: ranking global e entre amigos.
- `prisma`: acesso ao banco.

Camadas:

- `controller`: contratos HTTP.
- `service`: regras de negócio.
- `common`: filtros, interceptors, decorators e pipes.
- `prisma`: persistência e acesso ao PostgreSQL.

## Modelagem inicial

Principais entidades:

- `User`
- `UserProfile`
- `UserSession`
- `PasswordResetToken`
- `MealTemplate`
- `DietPlan`
- `FoodReference`
- `MealLog`
- `MealItem`
- `FavoriteMeal`
- `DailyProgress`
- `DailyScore`
- `WeightLog`
- `AchievementDefinition`
- `UserAchievement`
- `FriendRequest`
- `Friendship`
- `RankingSnapshot`

## Contratos principais

### `POST /onboarding/complete`

```json
{
  "age": 28,
  "gender": "female",
  "weightKg": 72.5,
  "heightCm": 168,
  "goal": "weight_loss",
  "activityLevel": "moderate",
  "preferences": ["Alta Proteina", "Mediterranea"],
  "restrictions": ["Lactose"],
  "meals": [
    { "name": "Cafe da Manha", "time": "07:00" },
    { "name": "Almoco", "time": "12:30" },
    { "name": "Jantar", "time": "20:00" }
  ]
}
```

### `GET /diets/options`

```json
{
  "success": true,
  "data": {
    "recommendedStrategy": "moderate",
    "options": [
      {
        "id": "diet_1",
        "strategy": "conservative",
        "targetCalories": 2010,
        "macros": { "protein": 150, "carbs": 210, "fats": 55, "calories": 2010 },
        "distribution": [
          { "mealTemplateId": "meal_1", "mealName": "Cafe da Manha", "calories": 503 }
        ]
      }
    ]
  }
}
```

### `GET /users/me/bootstrap`

Endpoint pensado para substituir os mocks do `AppContext`:

```json
{
  "success": true,
  "data": {
    "user": { "id": "usr_1", "name": "Ana", "email": "ana@email.com" },
    "hasCompletedOnboarding": true,
    "userProfile": {},
    "currentDiet": {},
    "dailyProgress": {},
    "streak": { "current": 6, "best": 14, "lastQualifiedDate": "2026-04-04" },
    "friends": [],
    "achievements": [],
    "meals": []
  }
}
```

## Regra de gamificacao

Score diario:

- 40 pontos por aderencia calorica.
- 25 pontos por proteina.
- 15 pontos por carboidrato.
- 10 pontos por gordura.
- 10 pontos por completude das refeicoes planejadas.

Streak:

- conta apenas quando o score do dia for maior ou igual a 70 e houver ao menos uma refeicao registrada.

Niveis:

- baseados no score total acumulado.
- regra inicial: nivel 1 ate 499, depois +1 a cada 500 pontos.

Conquistas:

- primeira refeicao
- streak de 7 dias
- dia perfeito
- streak de 30 dias
- 7 dias batendo proteina
- 5 registros matinais antes das 08:00
- 5 amigos aceitos
- top 10 global

## Como as 3 dietas sao geradas sem IA

1. Calcula BMR via Mifflin-St Jeor.
2. Calcula TDEE com multiplicador do nivel de atividade.
3. Aplica ajuste por objetivo e estrategia:
   - emagrecimento e definicao usam deficit.
   - ganho de massa usa superavit.
   - recomposicao orbita entre leve deficit, manutencao e leve superavit.
4. Define proteina por kg conforme objetivo.
5. Define gordura minima por kg.
6. Usa carboidrato como macro residual.
7. Distribui metas pelas refeicoes cadastradas no onboarding.

## Plano de implementacao por fases

1. Base de infraestrutura, auth, Prisma e modelos.
2. Onboarding, templates de refeicao e dietas.
3. Diario alimentar, foods API e progresso diario.
4. Gamificacao, conquistas, amigos e ranking.
5. Integracao da UI com um `api-client` ou chamadas diretas.
