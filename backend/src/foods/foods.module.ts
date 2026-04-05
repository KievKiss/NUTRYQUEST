import { Module } from '@nestjs/common';
import { FoodsController } from './foods.controller';
import { FoodRepository } from './food.repository';
import { FoodsService } from './foods.service';
import { OpenFoodFactsService } from './open-food-facts.service';
import { UserFoodsController } from './user-foods.controller';
import { UserFoodsService } from './user-foods.service';

@Module({
  controllers: [FoodsController, UserFoodsController],
  providers: [FoodsService, FoodRepository, OpenFoodFactsService, UserFoodsService],
  exports: [FoodsService, UserFoodsService],
})
export class FoodsModule {}
