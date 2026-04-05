# NutryQuest Backend

Backend em NestJS para a plataforma NutryQuest, pensado para alimentar a UI React já existente em `../UI`.

## Módulos

- `auth`
- `users`
- `onboarding`
- `diets`
- `foods`
- `meals`
- `progress`
- `gamification`
- `friends`
- `ranking`

## Executando localmente

1. Copie `backend/.env.example` para `backend/.env`.
2. Suba o banco com `docker compose up -d postgres`.
3. Instale dependências com `npm install`.
4. Rode `npx prisma migrate dev`.
5. Rode `npx prisma db seed`.
6. Suba a API com `npm run start:dev`.

## Documentação

- Arquitetura e plano: `docs/architecture.md`
- Contratos de API: `docs/api.md`
