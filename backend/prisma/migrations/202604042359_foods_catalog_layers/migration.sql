ALTER TYPE "FoodSource" RENAME VALUE 'CUSTOM' TO 'MANUAL';
ALTER TYPE "FoodSource" ADD VALUE IF NOT EXISTS 'BRANDED';
ALTER TYPE "FoodSource" ADD VALUE IF NOT EXISTS 'BARCODE';

CREATE TYPE "FoodCatalogLayer" AS ENUM ('BASE', 'BRANDED', 'BARCODE');

ALTER TABLE "FoodReference"
ADD COLUMN "catalogLayer" "FoodCatalogLayer" NOT NULL DEFAULT 'BASE',
ADD COLUMN "sourceDataset" TEXT,
ADD COLUMN "barcode" TEXT,
ADD COLUMN "normalizedBrand" TEXT;

ALTER TABLE "MealItem"
ADD COLUMN "userFoodId" TEXT;

CREATE TABLE "user_foods" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "brand" TEXT,
    "normalizedBrand" TEXT,
    "barcode" TEXT,
    "servingDescription" TEXT NOT NULL,
    "servingGrams" DOUBLE PRECISION NOT NULL,
    "calories" DOUBLE PRECISION NOT NULL,
    "proteinGrams" DOUBLE PRECISION NOT NULL,
    "carbsGrams" DOUBLE PRECISION NOT NULL,
    "fatGrams" DOUBLE PRECISION NOT NULL,
    "fiberGrams" DOUBLE PRECISION,
    "sodiumMg" DOUBLE PRECISION,
    "sugarGrams" DOUBLE PRECISION,
    "notes" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "user_foods_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "user_food_aliases" (
    "id" TEXT NOT NULL,
    "userFoodId" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "normalizedAlias" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "user_food_aliases_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "food_import_states" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "dataset" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "lastPage" INTEGER NOT NULL DEFAULT 0,
    "pageSize" INTEGER NOT NULL DEFAULT 0,
    "lastCursor" TEXT,
    "lastQuery" TEXT,
    "totalImported" INTEGER NOT NULL DEFAULT 0,
    "lastRunAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "food_import_states_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FoodReference_barcode_idx" ON "FoodReference"("barcode");
CREATE INDEX "FoodReference_sourceDataset_idx" ON "FoodReference"("sourceDataset");
CREATE INDEX "FoodReference_catalogLayer_normalizedName_idx" ON "FoodReference"("catalogLayer", "normalizedName");
CREATE INDEX "FoodReference_normalizedName_normalizedBrand_idx" ON "FoodReference"("normalizedName", "normalizedBrand");
CREATE INDEX "MealItem_userFoodId_idx" ON "MealItem"("userFoodId");
CREATE INDEX "user_foods_userId_normalizedName_idx" ON "user_foods"("userId", "normalizedName");
CREATE INDEX "user_foods_barcode_idx" ON "user_foods"("barcode");
CREATE INDEX "user_foods_normalizedName_normalizedBrand_idx" ON "user_foods"("normalizedName", "normalizedBrand");
CREATE UNIQUE INDEX "user_food_aliases_userFoodId_normalizedAlias_key" ON "user_food_aliases"("userFoodId", "normalizedAlias");
CREATE INDEX "user_food_aliases_normalizedAlias_idx" ON "user_food_aliases"("normalizedAlias");
CREATE UNIQUE INDEX "food_import_states_provider_dataset_mode_key" ON "food_import_states"("provider", "dataset", "mode");

ALTER TABLE "user_foods"
ADD CONSTRAINT "user_foods_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "user_food_aliases"
ADD CONSTRAINT "user_food_aliases_userFoodId_fkey" FOREIGN KEY ("userFoodId") REFERENCES "user_foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "MealItem"
ADD CONSTRAINT "MealItem_userFoodId_fkey" FOREIGN KEY ("userFoodId") REFERENCES "user_foods"("id") ON DELETE SET NULL ON UPDATE CASCADE;
