ALTER TABLE "FoodReference"
ADD COLUMN "normalizedName" TEXT NOT NULL DEFAULT '',
ADD COLUMN "description" TEXT;

UPDATE "FoodReference"
SET "normalizedName" = LOWER("name")
WHERE "normalizedName" = '';

CREATE TABLE "nutrients" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 100,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "nutrients_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "food_nutrients" (
    "id" TEXT NOT NULL,
    "foodId" TEXT NOT NULL,
    "nutrientId" TEXT NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "food_nutrients_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "food_portions" (
    "id" TEXT NOT NULL,
    "foodId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "gramWeight" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "food_portions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "food_aliases" (
    "id" TEXT NOT NULL,
    "foodId" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "normalizedAlias" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "food_aliases_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "nutrients_code_key" ON "nutrients"("code");
CREATE INDEX "nutrients_name_idx" ON "nutrients"("name");
CREATE INDEX "FoodReference_normalizedName_idx" ON "FoodReference"("normalizedName");

CREATE UNIQUE INDEX "food_nutrients_foodId_nutrientId_key" ON "food_nutrients"("foodId", "nutrientId");
CREATE INDEX "food_nutrients_nutrientId_idx" ON "food_nutrients"("nutrientId");

CREATE INDEX "food_portions_foodId_gramWeight_idx" ON "food_portions"("foodId", "gramWeight");

CREATE UNIQUE INDEX "food_aliases_foodId_normalizedAlias_key" ON "food_aliases"("foodId", "normalizedAlias");
CREATE INDEX "food_aliases_normalizedAlias_idx" ON "food_aliases"("normalizedAlias");

ALTER TABLE "food_nutrients"
ADD CONSTRAINT "food_nutrients_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "FoodReference"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "food_nutrients"
ADD CONSTRAINT "food_nutrients_nutrientId_fkey" FOREIGN KEY ("nutrientId") REFERENCES "nutrients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "food_portions"
ADD CONSTRAINT "food_portions_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "FoodReference"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "food_aliases"
ADD CONSTRAINT "food_aliases_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "FoodReference"("id") ON DELETE CASCADE ON UPDATE CASCADE;
