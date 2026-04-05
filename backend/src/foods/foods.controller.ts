import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  FoodNutritionQuery,
  SearchFoodsLegacyQuery,
  SearchFoodsQuery,
  foodNutritionQuerySchema,
  searchFoodsLegacyQuerySchema,
  searchFoodsQuerySchema,
} from './dto/food.schemas';
import { FoodsService } from './foods.service';

@Controller('foods')
@UseGuards(JwtAuthGuard)
export class FoodsController {
  constructor(private readonly foodsService: FoodsService) {}

  @Get()
  async list(
    @CurrentUser() user: { userId: string },
    @Query(new ZodValidationPipe(searchFoodsQuerySchema)) query: SearchFoodsQuery,
  ) {
    return this.foodsService.searchFoods(user.userId, query.search, query.page, query.pageSize);
  }

  @Get('search')
  async legacySearch(
    @CurrentUser() user: { userId: string },
    @Query(new ZodValidationPipe(searchFoodsLegacyQuerySchema)) query: SearchFoodsLegacyQuery,
  ) {
    return this.foodsService.searchFoods(user.userId, query.q, query.page, query.pageSize);
  }

  @Get('barcode/:barcode')
  async lookupBarcode(
    @CurrentUser() user: { userId: string },
    @Param('barcode') barcode: string,
  ) {
    return this.foodsService.lookupFoodByBarcode(user.userId, barcode);
  }

  @Get(':identifier/nutrition')
  async getNutrition(
    @CurrentUser() user: { userId: string },
    @Param('identifier') identifier: string,
    @Query(new ZodValidationPipe(foodNutritionQuerySchema)) query: FoodNutritionQuery,
  ) {
    return this.foodsService.getFoodNutrition(user.userId, identifier, query.grams);
  }

  @Get(':identifier')
  async getByIdentifier(@CurrentUser() user: { userId: string }, @Param('identifier') identifier: string) {
    return this.foodsService.getFoodDetails(user.userId, identifier);
  }
}
