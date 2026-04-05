import './import-usda-v2';
/*
import { Prisma, PrismaClient } from '@prisma/client';
import {
  buildSearchAliases,
  createPortionDescription,
  localizeFoodName,
  localizeServingUnit,
  normalizeSearchValue,
  resolveNutrientDefinition,
  summarizeMacros,
} from '../src/foods/food.utils';

interface UsdaSearchResponse {
  foods?: Array<Record<string, unknown>>;
}

interface ImportOptions {
  apiKey: string;
  query: string;
  pageSize: number;
  maxPages: number;
  dataTypes: string[];
  fdcIds: string[];
}

const prisma = new PrismaClient();
const USDA_BASE_URL = 'https://api.nal.usda.gov/fdc/v1';

function parseArgs(argv: string[]) {
  const entries = new Map<string, string>();

  for (const argument of argv) {
    if (!argument.startsWith('--')) {
      continue;
    }

    const [key, ...valueParts] = argument.slice(2).split('=');
    entries.set(key, valueParts.join('='));
  }

  return entries;
}

function getEnv(name: string) {
  const value = process.env[name]?.trim();
  return value ? value : '';
}

function buildOptions() {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile('.env');
  }

  const args = parseArgs(process.argv.slice(2));
  const apiKey = args.get('apiKey') || getEnv('FOOD_DATA_CENTRAL_API_KEY');
  const query = args.get('query') ?? '';
  const fdcIds = (args.get('fdcIds') ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
  const pageSize = Number(args.get('pageSize') ?? 25);
  const maxPages = Number(args.get('maxPages') ?? 2);
  const dataTypes = (args.get('dataTypes') ?? 'Foundation,SR Legacy')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (!apiKey) {
    throw new Error('FOOD_DATA_CENTRAL_API_KEY nao informado.');
  }

  if (!query && fdcIds.length === 0) {
    throw new Error('Informe --query=... ou --fdcIds=1,2,3 para importar.');
  }

  return {
    apiKey,
    query,
    pageSize: Number.isFinite(pageSize) && pageSize > 0 ? Math.min(Math.floor(pageSize), 50) : 25,
    maxPages: Number.isFinite(maxPages) && maxPages > 0 ? Math.min(Math.floor(maxPages), 20) : 2,
    dataTypes,
    fdcIds,
  } satisfies ImportOptions;
}

async function fetchSearchResults(options: ImportOptions) {
  if (!options.query) {
    return [] as Array<Record<string, unknown>>;
  }

  const results: Array<Record<string, unknown>> = [];

  for (let pageNumber = 1; pageNumber <= options.maxPages; pageNumber += 1) {
    const response = await fetch(`${USDA_BASE_URL}/foods/search?api_key=${encodeURIComponent(options.apiKey)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: options.query,
        pageSize: options.pageSize,
        pageNumber,
        dataType: options.dataTypes,
      }),
    });

    if (!response.ok) {
      throw new Error(`Falha ao buscar USDA: ${response.status} ${response.statusText}`);
    }

    const payload = (await response.json()) as UsdaSearchResponse;
    const foods = payload.foods ?? [];

    if (foods.length === 0) {
      break;
    }

    results.push(...foods);
  }

  return results;
}

async function fetchFoodDetails(apiKey: string, fdcId: string) {
  const response = await fetch(
    `${USDA_BASE_URL}/food/${encodeURIComponent(fdcId)}?api_key=${encodeURIComponent(apiKey)}`,
  );

  if (!response.ok) {
    throw new Error(`Falha ao consultar alimento ${fdcId}: ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as Record<string, unknown>;
}

function extractNutrientValues(food: Record<string, unknown>) {
  const rawNutrients = Array.isArray(food.foodNutrients) ? food.foodNutrients : [];

  return rawNutrients
    .map((item) => {
      if (!item || typeof item !== 'object') {
        return null;
      }

      const nutrientName =
        String(
          (item as { nutrientName?: unknown }).nutrientName ??
            (item as { nutrient?: { name?: unknown; nutrientName?: unknown } }).nutrient?.name ??
            (item as { nutrient?: { name?: unknown; nutrientName?: unknown } }).nutrient?.nutrientName ??
            '',
        ).trim();
      const nutrientUnit =
        String(
          (item as { unitName?: unknown }).unitName ??
            (item as { nutrient?: { unitName?: unknown } }).nutrient?.unitName ??
            '',
        ).trim();
      const nutrientNumber = String(
        (item as { nutrientNumber?: unknown }).nutrientNumber ??
          (item as { nutrient?: { number?: unknown } }).nutrient?.number ??
          '',
      ).trim();
      const value = Number((item as { value?: unknown; amount?: unknown }).value ?? (item as { amount?: unknown }).amount ?? 0);

      if (!nutrientName || !nutrientUnit || !Number.isFinite(value)) {
        return null;
      }

      const resolved = resolveNutrientDefinition({
        code: nutrientNumber ? `USDA_${nutrientNumber}` : undefined,
        name: nutrientName,
        unit: nutrientUnit,
      });

      return {
        code: resolved.code,
        name: resolved.name,
        unit: resolved.unit,
        sortOrder: resolved.sortOrder,
        value,
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));
}

function extractPortions(food: Record<string, unknown>) {
  const portions = Array.isArray(food.foodPortions) ? food.foodPortions : [];
  const normalizedPortions = portions
    .map((portion) => {
      if (!portion || typeof portion !== 'object') {
        return null;
      }

      const gramWeight = Number((portion as { gramWeight?: unknown }).gramWeight ?? 0);
      const modifier = String((portion as { modifier?: unknown }).modifier ?? '').trim();
      const measureUnit = String(
        (portion as { measureUnit?: { name?: unknown; abbreviation?: unknown } }).measureUnit?.abbreviation ??
          (portion as { measureUnit?: { name?: unknown; abbreviation?: unknown } }).measureUnit?.name ??
          '',
      ).trim();
      const amount = Number((portion as { amount?: unknown }).amount ?? 1);
      const portionDescription = String((portion as { portionDescription?: unknown }).portionDescription ?? '').trim();

      if (!Number.isFinite(gramWeight) || gramWeight <= 0) {
        return null;
      }

      const description =
        portionDescription ||
        `${Number.isFinite(amount) && amount > 0 ? amount : 1} ${modifier || measureUnit || createPortionDescription(gramWeight)}`.trim();

      return {
        description,
        gramWeight,
      };
    })
    .filter((portion): portion is NonNullable<typeof portion> => Boolean(portion));

  if (normalizedPortions.length > 0) {
    return normalizedPortions;
  }

  return [
    {
      description: createPortionDescription(Number(food.servingSize ?? 100), localizeServingUnit(String(food.servingSizeUnit ?? 'g'))),
      gramWeight: Number(food.servingSize ?? 100),
    },
  ];
}

async function upsertUsdaFood(detail: Record<string, unknown>, queryAlias?: string) {
  const externalId = String(detail.fdcId ?? '');

  if (!externalId) {
    throw new Error('Resposta USDA sem fdcId.');
  }

  const name = String(detail.description ?? `USDA ${externalId}`);
  const nutrientValues = extractNutrientValues(detail);
  const macroSummary = summarizeMacros(nutrientValues);
  const aliases = buildSearchAliases(localizeFoodName(name), queryAlias ? [queryAlias, name] : [name]);
  const portions = extractPortions(detail);

  const nutrientDefinitions = await Promise.all(
    nutrientValues.map((nutrient) =>
      prisma.nutrient.upsert({
        where: { code: nutrient.code },
        update: {
          name: nutrient.name,
          unit: nutrient.unit,
          sortOrder: nutrient.sortOrder,
        },
        create: {
          code: nutrient.code,
          name: nutrient.name,
          unit: nutrient.unit,
          sortOrder: nutrient.sortOrder,
        },
      }),
    ),
  );

  const nutrientIdByCode = new Map(nutrientDefinitions.map((nutrient) => [nutrient.code, nutrient.id]));

  await prisma.foodReference.upsert({
    where: { externalId },
    update: {
      source: 'USDA',
      name,
      normalizedName: normalizeSearchValue(name),
      description: String(detail.additionalDescriptions ?? detail.ingredients ?? '').trim() || null,
      brand: detail.brandName ? String(detail.brandName) : null,
      servingSize: Number(detail.servingSize ?? 100) > 0 ? Number(detail.servingSize) : 100,
      servingUnit: String(detail.servingSizeUnit ?? 'g'),
      calories: macroSummary.calories,
      proteinGrams: macroSummary.proteinGrams,
      carbsGrams: macroSummary.carbsGrams,
      fatGrams: macroSummary.fatGrams,
      metadata: detail as Prisma.JsonObject,
      aliases: {
        deleteMany: {},
        create: aliases.map((alias) => ({
          alias,
          normalizedAlias: normalizeSearchValue(alias),
        })),
      },
      portions: {
        deleteMany: {},
        create: portions,
      },
      nutrients: {
        deleteMany: {},
        create: nutrientValues.map((nutrient) => ({
          nutrientId: nutrientIdByCode.get(nutrient.code) ?? '',
          value: nutrient.value,
        })),
      },
    },
    create: {
      externalId,
      source: 'USDA',
      name,
      normalizedName: normalizeSearchValue(name),
      description: String(detail.additionalDescriptions ?? detail.ingredients ?? '').trim() || null,
      brand: detail.brandName ? String(detail.brandName) : null,
      servingSize: Number(detail.servingSize ?? 100) > 0 ? Number(detail.servingSize) : 100,
      servingUnit: String(detail.servingSizeUnit ?? 'g'),
      calories: macroSummary.calories,
      proteinGrams: macroSummary.proteinGrams,
      carbsGrams: macroSummary.carbsGrams,
      fatGrams: macroSummary.fatGrams,
      metadata: detail as Prisma.JsonObject,
      aliases: {
        create: aliases.map((alias) => ({
          alias,
          normalizedAlias: normalizeSearchValue(alias),
        })),
      },
      portions: {
        create: portions,
      },
      nutrients: {
        create: nutrientValues.map((nutrient) => ({
          nutrientId: nutrientIdByCode.get(nutrient.code) ?? '',
          value: nutrient.value,
        })),
      },
    },
  });
}

async function main() {
  const options = buildOptions();
  const foodIds = new Set<string>(options.fdcIds);

  if (options.query) {
    console.log(`Buscando USDA por query: "${options.query}"`);
    const searchResults = await fetchSearchResults(options);

    for (const food of searchResults) {
      const fdcId = String(food.fdcId ?? '');

      if (fdcId) {
        foodIds.add(fdcId);
      }
    }
  }

  let importedCount = 0;

  for (const fdcId of foodIds) {
    console.log(`Importando alimento USDA ${fdcId}...`);
    const detail = await fetchFoodDetails(options.apiKey, fdcId);
    await upsertUsdaFood(detail, options.query || undefined);
    importedCount += 1;
  }

  console.log(`Importacao concluida. ${importedCount} alimento(s) processado(s).`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
*/
