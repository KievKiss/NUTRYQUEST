# NutryQuest API Contracts

Todas as respostas de sucesso usam envelope:

```json
{
  "success": true,
  "data": {}
}
```

Erros seguem:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Payload invalido",
    "details": []
  }
}
```

## Auth

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /auth/me`

## Users

- `GET /users/me/bootstrap`
- `PATCH /users/me/profile`
- `DELETE /users/me`

## Onboarding

- `GET /onboarding/status`
- `POST /onboarding/complete`

## Diets

- `GET /diets/options`
- `GET /diets/current`
- `POST /diets/select`

## Foods

- `GET /foods/search?q=frango&page=1&pageSize=10`
- `GET /foods/:externalId`

## Meals

- `GET /meals/today?date=2026-04-04`
- `GET /meals/favorites`
- `POST /meals/logs`
- `PATCH /meals/logs/:mealLogId`
- `DELETE /meals/logs/:mealLogId`
- `POST /meals/logs/:mealLogId/duplicate`
- `POST /meals/logs/:mealLogId/favorite`

## Progress

- `GET /progress/daily?date=2026-04-04`
- `GET /progress/weekly?startDate=2026-03-30`
- `GET /progress/monthly?month=2026-04`
- `GET /progress/weight-logs`
- `POST /progress/weight-logs`

## Gamification

- `GET /gamification/summary`
- `GET /gamification/achievements`
- `GET /gamification/history?days=30`

## Friends

- `GET /friends`
- `GET /friends/requests`
- `POST /friends/requests`
- `POST /friends/requests/:requestId/accept`
- `POST /friends/requests/:requestId/reject`
- `DELETE /friends/:friendId`

## Ranking

- `GET /ranking/friends`
- `GET /ranking/global?limit=10`
