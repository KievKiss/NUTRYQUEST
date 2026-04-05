export interface NutrientDefinitionSeed {
  code: string;
  name: string;
  unit: string;
  sortOrder: number;
}

export interface NutrientValueSeed extends NutrientDefinitionSeed {
  value: number;
}

export interface PortionSeed {
  description: string;
  gramWeight: number;
}

export const MACRO_NUTRIENT_CODES = {
  energy: 'ENERGY_KCAL',
  protein: 'PROTEIN',
  carbs: 'CARBS',
  fat: 'FAT',
} as const;

export const CORE_NUTRIENTS: NutrientDefinitionSeed[] = [
  { code: 'ENERGY_KCAL', name: 'Energy', unit: 'kcal', sortOrder: 1 },
  { code: 'PROTEIN', name: 'Protein', unit: 'g', sortOrder: 2 },
  { code: 'CARBS', name: 'Carbohydrate', unit: 'g', sortOrder: 3 },
  { code: 'FAT', name: 'Total Fat', unit: 'g', sortOrder: 4 },
  { code: 'FIBER', name: 'Fiber', unit: 'g', sortOrder: 10 },
  { code: 'SUGAR', name: 'Sugars', unit: 'g', sortOrder: 11 },
  { code: 'SODIUM', name: 'Sodium', unit: 'mg', sortOrder: 12 },
  { code: 'CHOLESTEROL', name: 'Cholesterol', unit: 'mg', sortOrder: 13 },
  { code: 'SATURATED_FAT', name: 'Saturated Fat', unit: 'g', sortOrder: 14 },
  { code: 'POTASSIUM', name: 'Potassium', unit: 'mg', sortOrder: 15 },
  { code: 'CALCIUM', name: 'Calcium', unit: 'mg', sortOrder: 16 },
  { code: 'IRON', name: 'Iron', unit: 'mg', sortOrder: 17 },
  { code: 'MAGNESIUM', name: 'Magnesium', unit: 'mg', sortOrder: 18 },
  { code: 'ZINC', name: 'Zinc', unit: 'mg', sortOrder: 19 },
  { code: 'VITAMIN_A', name: 'Vitamin A', unit: 'µg', sortOrder: 20 },
  { code: 'VITAMIN_C', name: 'Vitamin C', unit: 'mg', sortOrder: 21 },
  { code: 'VITAMIN_D', name: 'Vitamin D', unit: 'µg', sortOrder: 22 },
  { code: 'VITAMIN_B12', name: 'Vitamin B12', unit: 'µg', sortOrder: 23 },
  { code: 'FOLATE', name: 'Folate', unit: 'µg', sortOrder: 24 },
];

const servingUnitTranslations: Record<string, string> = {
  g: 'g',
  gram: 'g',
  grams: 'g',
  grm: 'g',
  ml: 'ml',
  mlt: 'ml',
  kg: 'kg',
  cup: 'xicara',
  cups: 'xicaras',
  tbsp: 'colher de sopa',
  tsp: 'colher de cha',
  oz: 'oz',
  piece: 'unidade',
  pieces: 'unidades',
  serving: 'porcao',
  servings: 'porcoes',
  slice: 'fatia',
  slices: 'fatias',
};

const queryTranslations: Array<[RegExp, string]> = [
  [/\bpeito de frango\b/gi, 'chicken breast'],
  [/\bfrango\b/gi, 'chicken'],
  [/\barroz\b/gi, 'rice'],
  [/\bfeijao\b/gi, 'beans'],
  [/\bovos?\b/gi, 'egg'],
  [/\bbanana\b/gi, 'banana'],
  [/\baveia\b/gi, 'oats'],
  [/\bbatata doce\b/gi, 'sweet potato'],
  [/\bbatata\b/gi, 'potato'],
  [/\bcarne\b/gi, 'beef'],
  [/\bqueijo\b/gi, 'cheese'],
  [/\bleite\b/gi, 'milk'],
  [/\biogurte\b/gi, 'yogurt'],
  [/\bbrocolis\b/gi, 'broccoli'],
  [/\bsalmao\b/gi, 'salmon'],
  [/\bmacarrao\b/gi, 'pasta'],
  [/\bmaca\b/gi, 'apple'],
  [/\bmamao\b/gi, 'papaya'],
];

const foodNameTranslations: Array<[RegExp, string]> = [
  [/\bchicken breast\b/gi, 'peito de frango'],
  [/\bgrilled chicken\b/gi, 'frango grelhado'],
  [/\bchicken\b/gi, 'frango'],
  [/\brice\b/gi, 'arroz'],
  [/\bbeans\b/gi, 'feijao'],
  [/\boatmeal\b/gi, 'aveia'],
  [/\boats\b/gi, 'aveia'],
  [/\begg whites?\b/gi, 'claras de ovo'],
  [/\beggs?\b/gi, 'ovo'],
  [/\bsweet potato\b/gi, 'batata doce'],
  [/\bpotato\b/gi, 'batata'],
  [/\bbeef\b/gi, 'carne bovina'],
  [/\bground beef\b/gi, 'carne moida'],
  [/\bcheese\b/gi, 'queijo'],
  [/\bmilk\b/gi, 'leite'],
  [/\byogurt\b/gi, 'iogurte'],
  [/\bbroccoli\b/gi, 'brocolis'],
  [/\bsalmon\b/gi, 'salmao'],
  [/\bbread\b/gi, 'pao'],
  [/\bapple\b/gi, 'maca'],
  [/\bstrawberry\b/gi, 'morango'],
  [/\bbanana\b/gi, 'banana'],
  [/\bpapaya\b/gi, 'mamao'],
];

const nutrientNameSlugMap: Array<[RegExp, NutrientDefinitionSeed]> = [
  [/\benergy\b|\bcalories?\b/, CORE_NUTRIENTS[0]!],
  [/\bprotein\b/, CORE_NUTRIENTS[1]!],
  [/\bcarbohydrate\b|\bcarbs?\b/, CORE_NUTRIENTS[2]!],
  [/\btotal lipid\b|\bfat\b/, CORE_NUTRIENTS[3]!],
  [/\bfiber\b/, CORE_NUTRIENTS[4]!],
  [/\bsugars?\b/, CORE_NUTRIENTS[5]!],
  [/\bsodium\b/, CORE_NUTRIENTS[6]!],
  [/\bcholesterol\b/, CORE_NUTRIENTS[7]!],
  [/\bsaturated\b/, CORE_NUTRIENTS[8]!],
  [/\bpotassium\b/, CORE_NUTRIENTS[9]!],
  [/\bcalcium\b/, CORE_NUTRIENTS[10]!],
  [/\biron\b/, CORE_NUTRIENTS[11]!],
  [/\bmagnesium\b/, CORE_NUTRIENTS[12]!],
  [/\bzinc\b/, CORE_NUTRIENTS[13]!],
  [/\bvitamin a\b/, CORE_NUTRIENTS[14]!],
  [/\bvitamin c\b/, CORE_NUTRIENTS[15]!],
  [/\bvitamin d\b/, CORE_NUTRIENTS[16]!],
  [/\bvitamin b-?12\b/, CORE_NUTRIENTS[17]!],
  [/\bfolate\b/, CORE_NUTRIENTS[18]!],
];

export function normalizeSearchValue(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeBarcode(value: string) {
  return value.replace(/\D/g, '').trim();
}

export function normalizeOptionalText(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function translateFoodQuery(query: string) {
  return queryTranslations.reduce((result, [pattern, replacement]) => {
    return result.replace(pattern, replacement);
  }, normalizeSearchValue(query));
}

export function localizeFoodName(name: string) {
  const localized = foodNameTranslations.reduce((result, [pattern, replacement]) => {
    return result.replace(pattern, replacement);
  }, name);

  return localized
    .split(' ')
    .filter(Boolean)
    .map((part, index) => {
      if (index > 0 && ['de', 'da', 'do', 'com', 'sem', 'em'].includes(part.toLowerCase())) {
        return part.toLowerCase();
      }

      return `${part.charAt(0).toUpperCase()}${part.slice(1)}`;
    })
    .join(' ');
}

export function localizeServingUnit(unit: string) {
  const normalized = unit.trim().toLowerCase();
  return servingUnitTranslations[normalized] ?? unit;
}

export function createPortionDescription(gramWeight: number, unit = 'g') {
  const normalizedWeight = Number.isInteger(gramWeight) ? gramWeight.toString() : gramWeight.toFixed(1);
  return `${normalizedWeight}${unit}`;
}

export function getCoreNutrientDefinition(code: string) {
  return CORE_NUTRIENTS.find((nutrient) => nutrient.code === code) ?? null;
}

export function resolveNutrientDefinition(params: {
  code?: string;
  name: string;
  unit: string;
}) {
  if (params.code) {
    const coreMatch = getCoreNutrientDefinition(params.code);

    if (coreMatch) {
      return coreMatch;
    }
  }

  const normalizedName = normalizeSearchValue(params.name);
  const mapped = nutrientNameSlugMap.find(([pattern]) => pattern.test(normalizedName))?.[1];

  if (mapped) {
    return mapped;
  }

  return {
    code: buildNutrientCode(params.name, params.unit),
    name: params.name.trim(),
    unit: params.unit.trim(),
    sortOrder: 100,
  };
}

export function buildNutrientCode(name: string, unit: string) {
  const base = normalizeSearchValue(name).replace(/\s+/g, '_').toUpperCase();
  const normalizedUnit = normalizeSearchValue(unit).replace(/\s+/g, '_').toUpperCase();
  return `CUSTOM_${base || 'NUTRIENT'}_${normalizedUnit || 'UNIT'}`;
}

export function summarizeMacros(nutrients: NutrientValueSeed[]) {
  const findValue = (code: string) => nutrients.find((nutrient) => nutrient.code === code)?.value ?? 0;

  return {
    calories: findValue(MACRO_NUTRIENT_CODES.energy),
    proteinGrams: findValue(MACRO_NUTRIENT_CODES.protein),
    carbsGrams: findValue(MACRO_NUTRIENT_CODES.carbs),
    fatGrams: findValue(MACRO_NUTRIENT_CODES.fat),
  };
}

export function scaleNutrientValue(value: number, grams: number) {
  return Math.round(((value * grams) / 100) * 100) / 100;
}

export function dedupeAliases(values: string[]) {
  const unique = new Map<string, string>();

  for (const value of values) {
    const trimmed = value.trim();

    if (!trimmed) {
      continue;
    }

    const normalized = normalizeSearchValue(trimmed);

    if (!normalized || unique.has(normalized)) {
      continue;
    }

    unique.set(normalized, trimmed);
  }

  return Array.from(unique.values());
}

export function buildSearchAliases(name: string, aliases: string[] = []) {
  const localizedName = localizeFoodName(name);
  const translatedName = translateFoodQuery(name);

  return dedupeAliases([name, localizedName, translatedName, ...aliases]);
}
