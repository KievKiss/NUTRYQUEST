import { BadGatewayException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { lookup } from 'node:dns/promises';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP } from 'node:net';
import {
  buildSearchAliases,
  localizeFoodName,
  localizeServingUnit,
  normalizeBarcode,
  normalizeOptionalText,
  scaleNutrientValue,
  translateFoodQuery,
} from './food.utils';

interface OpenFoodFactsSearchResponse {
  count?: number;
  page?: number;
  page_count?: number;
  products?: Array<Record<string, unknown>>;
}

interface OpenFoodFactsProductResponse {
  status?: number;
  code?: string;
  product?: Record<string, unknown>;
}

type OpenFoodFactsMacroSet = {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
};

export interface OpenFoodFactsFood {
  id: string;
  externalId: string;
  barcode: string;
  source: 'open_food_facts';
  rawSource: 'open_food_facts';
  name: string;
  description: string | null;
  brand: string | null;
  image: string | null;
  aliases: string[];
  servingSize: number;
  servingUnit: string;
  portions: Array<{
    id: string;
    description: string;
    gramWeight: number;
  }>;
  macros: OpenFoodFactsMacroSet;
  micronutrients: Array<{
    code: string;
    name: string;
    unit: string;
    value: number;
  }>;
}

@Injectable()
export class OpenFoodFactsService {
  private readonly logger = new Logger(OpenFoodFactsService.name);
  private readonly apiBaseUrl =
    process.env.OPEN_FOOD_FACTS_API_URL?.trim() || 'https://world.openfoodfacts.net/api/v2';
  private readonly searchBaseUrl =
    process.env.OPEN_FOOD_FACTS_SEARCH_URL?.trim() || 'https://world.openfoodfacts.net/cgi/search.pl';
  private readonly timeoutMs = Number(process.env.OPEN_FOOD_FACTS_TIMEOUT_MS ?? 6000);
  private readonly retryCount = Number(process.env.OPEN_FOOD_FACTS_RETRY_COUNT ?? 1);
  private readonly cacheTtlMs = Number(process.env.OPEN_FOOD_FACTS_CACHE_TTL_MS ?? 60000);
  private readonly cache = new Map<string, { expiresAt: number; value: unknown }>();
  private readonly hostCache = new Map<string, { expiresAt: number; value: string }>();
  private readonly hostCacheTtlMs = 5 * 60 * 1000;

  async searchFoods(query: string, page = 1, pageSize = 20) {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      return {
        items: [],
        total: 0,
        page,
        pageSize,
        source: 'open_food_facts',
      };
    }

    const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
    const safePageSize =
      Number.isFinite(pageSize) && pageSize > 0 ? Math.min(Math.floor(pageSize), 50) : 20;

    const translatedQuery = translateFoodQuery(trimmedQuery);
    const candidateQueries = Array.from(
      new Set(
        [trimmedQuery, translatedQuery]
          .map((value) => value.trim())
          .filter(Boolean),
      ),
    );

    let fallbackResponse: {
      items: OpenFoodFactsFood[];
      total: number;
      page: number;
      pageSize: number;
      source: 'open_food_facts';
    } | null = null;

    for (const currentQuery of candidateQueries) {
      const url = new URL(this.searchBaseUrl);
      url.searchParams.set('search_terms', currentQuery);
      url.searchParams.set('search_simple', '1');
      url.searchParams.set('json', '1');
      url.searchParams.set('action', 'process');
      url.searchParams.set('page', String(safePage));
      url.searchParams.set('page_size', String(safePageSize));

      const payload = await this.requestJson<OpenFoodFactsSearchResponse>(
        url.toString(),
        `search:${currentQuery}:${safePage}:${safePageSize}`,
      );
      const products = Array.isArray(payload.products) ? payload.products : [];
      const items = products
        .map((product, index) => this.normalizeProduct(product, `search-${safePage}-${index}`))
        .filter((product): product is OpenFoodFactsFood => Boolean(product));

      const response = {
        items,
        total: Number.isFinite(Number(payload.count)) ? Number(payload.count) : items.length,
        page: safePage,
        pageSize: safePageSize,
        source: 'open_food_facts' as const,
      };

      if (response.items.length > 0) {
        return response;
      }

      fallbackResponse = response;
    }

    return (
      fallbackResponse ?? {
        items: [],
        total: 0,
        page: safePage,
        pageSize: safePageSize,
        source: 'open_food_facts' as const,
      }
    );
  }

  async getFoodByBarcode(barcode: string) {
    const normalizedBarcode = normalizeBarcode(barcode);

    if (!normalizedBarcode) {
      throw new NotFoundException({
        code: 'FOOD_NOT_FOUND',
        message: 'Alimento nao encontrado.',
      });
    }

    const url = `${this.apiBaseUrl}/product/${encodeURIComponent(normalizedBarcode)}.json`;
    const payload = await this.requestJson<OpenFoodFactsProductResponse>(
      url,
      `barcode:${normalizedBarcode}`,
    );

    if (payload.status !== 1 || !payload.product) {
      throw new NotFoundException({
        code: 'FOOD_NOT_FOUND',
        message: 'Alimento nao encontrado.',
      });
    }

    const product = this.normalizeProduct(payload.product, normalizedBarcode);

    if (!product) {
      throw new NotFoundException({
        code: 'FOOD_NOT_FOUND',
        message: 'Alimento nao encontrado.',
      });
    }

    return product;
  }

  async getNutrition(barcode: string, grams = 100) {
    const food = await this.getFoodByBarcode(barcode);
    const safeGrams = Math.round(Math.max(grams, 0.1) * 100) / 100;

    return {
      food: {
        id: food.id,
        externalId: food.externalId,
        name: food.name,
        description: food.description,
        source: food.source,
        image: food.image,
      },
      grams: safeGrams,
      per100g: {
        kcal: food.macros.calories,
        protein: food.macros.protein,
        carbs: food.macros.carbs,
        fat: food.macros.fats,
        micronutrients: food.micronutrients,
      },
      proportional: {
        kcal: scaleNutrientValue(food.macros.calories, safeGrams),
        protein: scaleNutrientValue(food.macros.protein, safeGrams),
        carbs: scaleNutrientValue(food.macros.carbs, safeGrams),
        fat: scaleNutrientValue(food.macros.fats, safeGrams),
        micronutrients: food.micronutrients.map((nutrient) => ({
          ...nutrient,
          value: scaleNutrientValue(nutrient.value, safeGrams),
        })),
      },
      portions: food.portions,
    };
  }

  private async requestJson<T>(url: string, cacheKey: string): Promise<T> {
    const cached = this.cache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value as T;
    }

    let lastError: unknown = null;

    for (let attempt = 0; attempt <= this.retryCount; attempt += 1) {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        const payload = await this.performRequest<T>(url, controller.signal);
        this.cache.set(cacheKey, {
          expiresAt: Date.now() + this.cacheTtlMs,
          value: payload,
        });
        return payload;
      } catch (error) {
        lastError = error;

        if (error instanceof NotFoundException) {
          throw error;
        }

        const errorMessage = error instanceof Error ? error.message : String(error);
        this.logger.warn(
          `Open Food Facts request failed (${attempt + 1}/${this.retryCount + 1}) for ${url}: ${errorMessage}`,
        );

        if (attempt < this.retryCount) {
          await this.sleep(200 * (attempt + 1));
          continue;
        }
      } finally {
        clearTimeout(timeoutHandle);
      }
    }

    const errorMessage = lastError instanceof Error ? lastError.message : String(lastError);
    this.logger.error(`Open Food Facts failed for ${url}: ${errorMessage}`);
    throw new BadGatewayException({
      code: 'OPEN_FOOD_FACTS_ERROR',
      message: 'Nao foi possivel consultar o Open Food Facts agora.',
    });
  }

  private normalizeProduct(product: Record<string, unknown>, fallbackId: string) {
    const barcode = normalizeBarcode(
      String(product.code ?? product._id ?? fallbackId).trim(),
    );

    if (!barcode) {
      return null;
    }

    const name = normalizeOptionalText(
      String(
        product.product_name_pt ??
          product.product_name ??
          product.generic_name_pt ??
          product.generic_name ??
          '',
      ),
    );

    if (!name) {
      return null;
    }

    const nutriments = this.readRecord(product.nutriments);
    const serving = this.extractServing(product);
    const brand = normalizeOptionalText(String(product.brands ?? '').split(',')[0] ?? '');
    const image =
      normalizeOptionalText(String(product.image_url ?? '')) ??
      normalizeOptionalText(String(product.image_front_url ?? '')) ??
      normalizeOptionalText(String(product.image_front_small_url ?? ''));
    const aliases = buildSearchAliases(name, [
      String(product.product_name ?? ''),
      String(product.product_name_pt ?? ''),
      String(product.generic_name ?? ''),
      String(product.generic_name_pt ?? ''),
      String(product.brands ?? ''),
    ]);

    const macros = {
      calories:
        this.readNumber(nutriments, 'energy-kcal_100g') ??
        this.readNumber(nutriments, 'energy-kcal_value') ??
        0,
      protein:
        this.readNumber(nutriments, 'proteins_100g') ??
        this.readNumber(nutriments, 'proteins_value') ??
        0,
      carbs:
        this.readNumber(nutriments, 'carbohydrates_100g') ??
        this.readNumber(nutriments, 'carbohydrates_value') ??
        0,
      fats:
        this.readNumber(nutriments, 'fat_100g') ??
        this.readNumber(nutriments, 'fat_value') ??
        0,
    } satisfies OpenFoodFactsMacroSet;

    return {
      id: barcode,
      externalId: barcode,
      barcode,
      source: 'open_food_facts' as const,
      rawSource: 'open_food_facts' as const,
      name: localizeFoodName(name),
      description:
        normalizeOptionalText(String(product.generic_name_pt ?? '')) ??
        normalizeOptionalText(String(product.generic_name ?? '')) ??
        normalizeOptionalText(String(product.ingredients_text_pt ?? '')) ??
        normalizeOptionalText(String(product.ingredients_text ?? '')),
      brand,
      image,
      aliases,
      servingSize: 100,
      servingUnit: 'g',
      portions: [
        {
          id: `portion-${barcode}-serving`,
          description: serving.description,
          gramWeight: serving.grams,
        },
        ...(serving.grams !== 100
          ? [
              {
                id: `portion-${barcode}-100g`,
                description: '100g',
                gramWeight: 100,
              },
            ]
          : []),
      ],
      macros,
      micronutrients: this.extractMicronutrients(nutriments),
    } satisfies OpenFoodFactsFood;
  }

  private extractServing(product: Record<string, unknown>) {
    const servingSizeText = String(product.serving_size ?? '').trim();
    const servingQuantity =
      this.toPositiveNumber(product.serving_quantity) ??
      this.extractLeadingNumber(servingSizeText) ??
      100;
    const servingUnit = this.extractServingUnit(servingSizeText) ?? 'g';

    return {
      grams: servingQuantity,
      unit: localizeServingUnit(servingUnit),
      description: servingSizeText || `${servingQuantity}${localizeServingUnit(servingUnit)}`,
    };
  }

  private extractMicronutrients(nutriments: Record<string, unknown>) {
    const ignoredKeys = new Set([
      'energy-kj',
      'energy-kcal',
      'energy',
      'proteins',
      'carbohydrates',
      'fat',
    ]);

    return Object.entries(nutriments)
      .filter(([key, value]) => key.endsWith('_100g') && typeof value !== 'object')
      .map(([key, value]) => {
        const nutrientKey = key.slice(0, -5);

        if (ignoredKeys.has(nutrientKey)) {
          return null;
        }

        const numericValue = this.toPositiveNumber(value);

        if (numericValue === undefined || numericValue <= 0) {
          return null;
        }

        const unit =
          normalizeOptionalText(String(nutriments[`${nutrientKey}_unit`] ?? '')) ??
          this.inferUnit(nutrientKey);

        return {
          code: `OFF_${nutrientKey.replace(/[^a-z0-9]+/gi, '_').toUpperCase()}`,
          name: nutrientKey
            .split(/[-_]/)
            .filter(Boolean)
            .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
            .join(' '),
          unit,
          value: numericValue,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .sort((left, right) => left.name.localeCompare(right.name, 'en'));
  }

  private inferUnit(key: string) {
    if (key.includes('vitamin') || key.includes('folate')) {
      return 'ug';
    }

    if (key.includes('sodium') || key.includes('potassium') || key.includes('calcium') || key.includes('iron')) {
      return 'mg';
    }

    return 'g';
  }

  private readRecord(value: unknown) {
    if (!value || typeof value !== 'object') {
      return {};
    }

    return value as Record<string, unknown>;
  }

  private readNumber(record: Record<string, unknown>, key: string) {
    return this.toPositiveNumber(record[key]) ?? (record[key] === 0 ? 0 : undefined);
  }

  private toPositiveNumber(value: unknown) {
    const parsed = typeof value === 'number' ? value : Number(String(value ?? '').replace(',', '.'));

    if (Number.isFinite(parsed)) {
      return parsed;
    }

    return undefined;
  }

  private extractLeadingNumber(value: string) {
    const match = value.match(/(\d+(?:[.,]\d+)?)/);
    return match?.[1] ? Number(match[1].replace(',', '.')) : undefined;
  }

  private extractServingUnit(value: string) {
    const match = value.trim().toLowerCase().match(/[a-z]+/);
    return match?.[0] ?? null;
  }

  private sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async performRequest<T>(urlString: string, signal: AbortSignal): Promise<T> {
    const url = new URL(urlString);
    const resolvedAddress = await this.resolveHost(url.hostname);
    const requestFn = url.protocol === 'http:' ? httpRequest : httpsRequest;

    this.logger.log(`Open Food Facts request: ${urlString} -> ${resolvedAddress}`);

    const rawBody = await new Promise<string>((resolve, reject) => {
      const request = requestFn(
        {
          hostname: url.hostname,
          port: url.port ? Number(url.port) : url.protocol === 'http:' ? 80 : 443,
          path: `${url.pathname}${url.search}`,
          method: 'GET',
          servername: url.hostname,
          family: 4,
          lookup: (_hostname, _options, callback) => {
            callback(null, resolvedAddress, 4);
          },
          headers: {
            Accept: 'application/json',
            'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
            Host: url.host,
            'User-Agent': 'NutryQuest/0.1',
          },
        },
        (response) => {
          const statusCode = response.statusCode ?? 0;
          const contentType = response.headers['content-type'] ?? 'unknown';
          let body = '';

          response.setEncoding('utf8');
          response.on('data', (chunk) => {
            body += chunk;
          });
          response.on('end', () => {
            if (statusCode === 404) {
              reject(
                new NotFoundException({
                  code: 'FOOD_NOT_FOUND',
                  message: 'Alimento nao encontrado.',
                }),
              );
              return;
            }

            if (statusCode < 200 || statusCode >= 300) {
              reject(
                new Error(
                  `Open Food Facts HTTP ${statusCode} (${contentType}): ${body.slice(0, 180)}`,
                ),
              );
              return;
            }

            resolve(body);
          });
        },
      );

      const abortRequest = () => {
        request.destroy(new Error(`Open Food Facts timeout after ${this.timeoutMs}ms`));
      };

      request.setTimeout(this.timeoutMs, abortRequest);
      signal.addEventListener('abort', abortRequest, { once: true });
      request.on('error', reject);
      request.end();
    });

    try {
      return JSON.parse(rawBody) as T;
    } catch (error) {
      this.logger.error(`Open Food Facts returned invalid JSON for ${urlString}: ${String(error)}`);
      throw new Error('Open Food Facts returned invalid JSON.');
    }
  }

  private async resolveHost(hostname: string) {
    if (isIP(hostname)) {
      return hostname;
    }

    const cached = this.hostCache.get(hostname);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const resolved = await lookup(hostname, { family: 4 });

    if (!resolved.address) {
      throw new Error(`Could not resolve Open Food Facts host: ${hostname}`);
    }

    this.hostCache.set(hostname, {
      expiresAt: Date.now() + this.hostCacheTtlMs,
      value: resolved.address,
    });

    return resolved.address;
  }
}
