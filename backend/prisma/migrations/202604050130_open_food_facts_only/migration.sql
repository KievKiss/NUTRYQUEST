-- DropForeignKey
ALTER TABLE "MealItem" DROP CONSTRAINT "MealItem_foodId_fkey";

-- DropForeignKey
ALTER TABLE "food_aliases" DROP CONSTRAINT "food_aliases_foodId_fkey";

-- DropForeignKey
ALTER TABLE "food_nutrients" DROP CONSTRAINT "food_nutrients_foodId_fkey";

-- DropForeignKey
ALTER TABLE "food_nutrients" DROP CONSTRAINT "food_nutrients_nutrientId_fkey";

-- DropForeignKey
ALTER TABLE "food_portions" DROP CONSTRAINT "food_portions_foodId_fkey";

-- DropIndex
DROP INDEX "MealItem_userFoodId_idx";

-- AlterTable
ALTER TABLE "MealItem" DROP COLUMN "foodId";

-- DropTable
DROP TABLE "FoodReference";

-- DropTable
DROP TABLE "food_aliases";

-- DropTable
DROP TABLE "food_import_states";

-- DropTable
DROP TABLE "food_nutrients";

-- DropTable
DROP TABLE "food_portions";

-- DropTable
DROP TABLE "nutrients";

-- DropEnum
DROP TYPE "FoodCatalogLayer";

-- DropEnum
DROP TYPE "FoodSource";
