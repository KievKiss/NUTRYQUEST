import { z } from 'zod';

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  APP_URL: z.string().url().default('http://localhost:3001'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(12),
  JWT_REFRESH_SECRET: z.string().min(12),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('30d'),
  REFRESH_COOKIE_NAME: z.string().default('nutryquest_refresh_token'),
  REFRESH_COOKIE_DOMAIN: z.string().optional().default(''),
  FOOD_DATA_CENTRAL_API_KEY: z.string().optional().default(''),
  OPEN_FOOD_FACTS_API_URL: z.string().url().optional().default('https://world.openfoodfacts.org/api/v2'),
  OPEN_FOOD_FACTS_SEARCH_URL: z.string().url().optional().default('https://world.openfoodfacts.org/cgi/search.pl'),
  OPEN_FOOD_FACTS_TIMEOUT_MS: z.coerce.number().int().positive().default(6000),
  OPEN_FOOD_FACTS_RETRY_COUNT: z.coerce.number().int().min(0).max(3).default(1),
  OPEN_FOOD_FACTS_CACHE_TTL_MS: z.coerce.number().int().positive().default(60000),
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().positive().default(30),
});

export function validateEnvironment(config: Record<string, unknown>) {
  return environmentSchema.parse(config);
}
