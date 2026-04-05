export interface BarcodeLookupNutrient {
  code?: string;
  name: string;
  unit: string;
  value: number;
}

export interface BarcodeLookupPortion {
  description: string;
  gramWeight: number;
}

export interface BarcodeLookupResult {
  provider: string;
  externalId: string;
  barcode: string;
  sourceDataset: string;
  name: string;
  description?: string | null;
  brand?: string | null;
  servingSize: number;
  servingUnit: string;
  aliases: string[];
  portions: BarcodeLookupPortion[];
  macros: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  micronutrients: BarcodeLookupNutrient[];
  rawPayload: Record<string, unknown>;
}
