import { FoodCatalogLayer, FoodSource, Prisma, PrismaClient } from '@prisma/client';
import {
  buildSearchAliases,
  createPortionDescription,
  localizeFoodName,
  localizeServingUnit,
  normalizeBarcode,
  normalizeSearchValue,
  resolveNutrientDefinition,
  summarizeMacros,
} from '../src/foods/food.utils';

const prisma = new PrismaClient();
const USDA_BASE_URL = 'https://api.nal.usda.gov/fdc/v1';

interface UsdaSearchResponse {
  foods?: Array<Record<string, unknown>>;
  totalHits?: number;
  currentPage?: number;
}

interface ImportOptions {
  apiKey: string;
  query: string;
  pageSize: number;
  maxPages: number;
  batchSize: number;
  startPage: number;
  dataTypes: string[];
  fdcIds: string[];
  fullImport: boolean;
  persistState: boolean;
  includeBranded: boolean;
}

type ResolvedNutrientValue = {
  code: string;
  name: string;
  unit: string;
  sortOrder: number;
  value: number;
};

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

function parseBoolean(value: string | undefined, defaultValue: boolean) {
  if (!value) {
    return defaultValue;
  }

  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

function parseCsv(value: string | undefined, fallback: string[]) {
  const entries = (value ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

  return entries.length > 0 ? entries : fallback;
}

function buildOptions() {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile('.env');
  }

  const args = parseArgs(process.argv.slice(2));
  const apiKey = args.get('apiKey') || getEnv('FOOD_DATA_CENTRAL_API_KEY');
  const query = args.get('query') ?? getEnv('USDA_IMPORT_QUERY');
  const fdcIds = parseCsv(args.get('fdcIds') ?? getEnv('USDA_IMPORT_FDC_IDS'), []);
  const dataTypes = parseCsv(
    args.get('dataTypes') ?? getEnv('USDA_IMPORT_DATASETS'),
    ['Foundation', 'SR Legacy', 'Survey (FNDDS)', 'Branded'],
  );
  const pageSize = Number(args.get('pageSize') ?? getEnv('USDA_IMPORT_PAGE_SIZE') ?? 50);
  const maxPages = Number(args.get('maxPages') ?? getEnv('USDA_IMPORT_MAX_PAGES') ?? 5);
  const batchSize = Number(args.get('batchSize') ?? getEnv('USDA_IMPORT_BATCH_SIZE') ?? 25);
  const startPage = Number(args.get('startPage') ?? getEnv('USDA_IMPORT_START_PAGE') ?? 1);
  const fullImport = parseBoolean(args.get('fullImport') ?? getEnv('USDA_IMPORT_FULL'), false);
  const persistState = parseBoolean(
    args.get('persistState') ?? getEnv('USDA_IMPORT_PERSIST_STATE'),
    true,
  );
  const includeBranded = parseBoolean(
    args.get('includeBranded') ?? getEnv('USDA_IMPORT_INCLUDE_BRANDED'),
    true,
  );

  if (!apiKey) {
    throw new Error('FOOD_DATA_CENTRAL_API_KEY nao informado.');
  }

  if (!query && !fullImport && fdcIds.length === 0) {
    throw new Error('Informe --query, --fullImport=true ou --fdcIds=1,2,3.');
  }

  return {
    apiKey,
    query,
    pageSize: Number.isFinite(pageSize) && pageSize > 0 ? Math.min(Math.floor(pageSize), 200) : 50,
    maxPages: Number.isFinite(maxPages) && maxPages > 0 ? Math.min(Math.floor(maxPages), 500) : 5,
    batchSize: Number.isFinite(batchSize) && batchSize > 0 ? Math.min(Math.floor(batchSize), 100) : 25,
    startPage: Number.isFinite(startPage) && startPage > 0 ? Math.floor(startPage) : 1,
    dataTypes,
    fdcIds,
    fullImport,
    persistState,
    includeBranded,
  } satisfies ImportOptions;
}

async function fetchSearchPage(options: ImportOptions, dataType: string, pageNumber: number) {
  const response = await fetch(`${USDA_BASE_URL}/foods/search?api_key=${encodeURIComponent(options.apiKey)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: options.query,
      pageSize: options.pageSize,
      pageNumber,
      dataType: [dataType],
    }),
  });

  if (!response.ok) {
    throw new Error(`Falha ao buscar USDA (${dataType}, pagina ${pageNumber}): ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as UsdaSearchResponse;
}

async function fetchListPage(options: ImportOptions, dataType: string, pageNumber: number) {
  const url = new URL(`${USDA_BASE_URL}/foods/list`);
  url.searchParams.set('api_key', options.apiKey);
  url.searchParams.set('pageSize', String(options.pageSize));
  url.searchParams.set('pageNumber', String(pageNumber));
  url.searchParams.set('dataType', dataType);

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Falha ao listar USDA (${dataType}, pagina ${pageNumber}): ${response.status} ${response.statusText}`);
  }

  const foods = (await response.json()) as Array<Record<string, unknown>>;
  return {
    foods,
    currentPage: pageNumber,
    totalHits: foods.length,
  } satisfies UsdaSearchResponse;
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

function isBrandedDataset(dataType: string) {
  return normalizeSearchValue(dataType).includes('branded');
}

function shouldImportFood(detail: Record<string, unknown>, includeBranded: boolean) {
  const dataType = String(detail.dataType ?? '');
  const description = String(detail.description ?? '').trim();

  if (!description) {
    return false;
  }

  if (isBrandedDataset(dataType) && !includeBranded) {
    return false;
  }

  return true;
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

async function ensureNutrientDefinitions(nutrients: ResolvedNutrientValue[]) {
  return Promise.all(
    nutrients.map((nutrient) =>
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
}

async function getImportState(dataset: string, mode: string, options: ImportOptions) {
  if (!options.persistState) {
    return null;
  }

  return prisma.foodImportState.findUnique({
    where: {
      provider_dataset_mode: {
        provider: 'usda',
        dataset,
        mode,
      },
    },
  });
}

async function upsertImportState(params: {
  dataset: string;
  mode: string;
  page: number;
  pageSize: number;
  query: string;
  totalImported: number;
  options: ImportOptions;
}) {
  if (!params.options.persistState) {
    return;
  }

  await prisma.foodImportState.upsert({
    where: {
      provider_dataset_mode: {
        provider: 'usda',
        dataset: params.dataset,
        mode: params.mode,
      },
    },
    update: {
      lastPage: params.page,
      pageSize: params.pageSize,
      lastQuery: params.query || null,
      totalImported: {
        increment: params.totalImported,
      },
      lastRunAt: new Date(),
    },
    create: {
      provider: 'usda',
      dataset: params.dataset,
      mode: params.mode,
      lastPage: params.page,
      pageSize: params.pageSize,
      lastQuery: params.query || null,
      totalImported: params.totalImported,
      lastRunAt: new Date(),
    },
  });
}

async function upsertUsdaFood(detail: Record<string, unknown>, queryAlias?: string) {
  const externalId = String(detail.fdcId ?? '');

  if (!externalId) {
    throw new Error('Resposta USDA sem fdcId.');
  }

  const name = String(detail.description ?? `USDA ${externalId}`);
  const dataType = String(detail.dataType ?? 'USDA');
  const nutrientValues = extractNutrientValues(detail);
  const macroSummary = summarizeMacros(nutrientValues);
  const brand = String(detail.brandName ?? '').trim() || null;
  const barcode = normalizeBarcode(String(detail.gtinUpc ?? '').trim()) || null;
  const aliases = buildSearchAliases(
    localizeFoodName(name),
    [queryAlias, name, brand ?? ''].filter((value): value is string => Boolean(value)),
  );
  const portions = extractPortions(detail);
  const nutrientDefinitions = await ensureNutrientDefinitions(nutrientValues);
  const nutrientIdByCode = new Map(nutrientDefinitions.map((nutrient) => [nutrient.code, nutrient.id]));
  const normalizedName = normalizeSearchValue(name);
  const normalizedBrand = brand ? normalizeSearchValue(brand) : null;
  const source = isBrandedDataset(dataType) ? FoodSource.BRANDED : FoodSource.USDA;
  const catalogLayer = isBrandedDataset(dataType) ? FoodCatalogLayer.BRANDED : FoodCatalogLayer.BASE;

  const existing = await prisma.foodReference.findFirst({
    where: {
      OR: [
        { externalId },
        ...(barcode ? [{ barcode }] : []),
        { normalizedName, normalizedBrand },
      ],
    },
  });

  const payload = {
    externalId,
    source,
    catalogLayer,
    sourceDataset: dataType,
    barcode,
    name,
    normalizedName,
    description: String(detail.additionalDescriptions ?? detail.ingredients ?? '').trim() || null,
    brand,
    normalizedBrand,
    servingSize: Number(detail.servingSize ?? 100) > 0 ? Number(detail.servingSize) : 100,
    servingUnit: String(detail.servingSizeUnit ?? 'g'),
    calories: macroSummary.calories,
    proteinGrams: macroSummary.proteinGrams,
    carbsGrams: macroSummary.carbsGrams,
    fatGrams: macroSummary.fatGrams,
    metadata: detail as Prisma.JsonObject,
  };

  if (existing) {
    await prisma.foodReference.update({
      where: { id: existing.id },
      data: {
        ...payload,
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
    });

    return;
  }

  await prisma.foodReference.create({
    data: {
      ...payload,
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

async function processFoodBatch(foodIds: string[], options: ImportOptions) {
  let importedCount = 0;

  for (const fdcId of foodIds) {
    const detail = await fetchFoodDetails(options.apiKey, fdcId);

    if (!shouldImportFood(detail, options.includeBranded)) {
      continue;
    }

    await upsertUsdaFood(detail, options.query || undefined);
    importedCount += 1;
  }

  return importedCount;
}

async function processDataset(dataset: string, options: ImportOptions) {
  const mode = options.fullImport ? 'full' : options.query ? `query:${normalizeSearchValue(options.query)}` : 'fdc_ids';
  const state = await getImportState(dataset, mode, options);
  const firstPage = Math.max(options.startPage, state ? state.lastPage + 1 : options.startPage);
  let totalImported = 0;

  for (let pageNumber = firstPage; pageNumber < firstPage + options.maxPages; pageNumber += 1) {
    const page = options.fullImport
      ? await fetchListPage(options, dataset, pageNumber)
      : await fetchSearchPage(options, dataset, pageNumber);
    const foods = page.foods ?? [];

    if (foods.length === 0) {
      break;
    }

    const ids = foods
      .map((food) => String(food.fdcId ?? '').trim())
      .filter(Boolean);

    for (let index = 0; index < ids.length; index += options.batchSize) {
      const batch = ids.slice(index, index + options.batchSize);
      totalImported += await processFoodBatch(batch, options);
    }

    await upsertImportState({
      dataset,
      mode,
      page: pageNumber,
      pageSize: options.pageSize,
      query: options.query,
      totalImported,
      options,
    });

    console.log(`[USDA] ${dataset} pagina ${pageNumber}: ${foods.length} resultado(s), ${totalImported} importado(s) no total.`);

    if (!options.fullImport && foods.length < options.pageSize) {
      break;
    }
  }

  return totalImported;
}

async function main() {
  const options = buildOptions();

  if (options.fdcIds.length > 0) {
    const imported = await processFoodBatch(options.fdcIds, options);
    console.log(`Importacao pontual concluida. ${imported} alimento(s) processado(s).`);
    return;
  }

  let importedCount = 0;

  for (const dataset of options.dataTypes) {
    importedCount += await processDataset(dataset, options);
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
