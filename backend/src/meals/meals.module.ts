import { Module } from '@nestjs/common';
import { FoodsModule } from '../foods/foods.module';
import { ProgressModule } from '../progress/progress.module';
import { MealsController } from './meals.controller';
import { MealsService } from './meals.service';

@Module({
  imports: [FoodsModule, ProgressModule],
  controllers: [MealsController],
  providers: [MealsService],
})
export class MealsModule {}
