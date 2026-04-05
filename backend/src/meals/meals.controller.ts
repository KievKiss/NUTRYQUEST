import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateMealLogInput,
  createMealLogSchema,
  UpdateMealLogInput,
  updateMealLogSchema,
} from './dto/meal-log.schemas';
import { MealsService } from './meals.service';

@Controller('meals')
@UseGuards(JwtAuthGuard)
export class MealsController {
  constructor(private readonly mealsService: MealsService) {}

  @Get('today')
  async getToday(
    @CurrentUser() user: { userId: string },
    @Query('date') date?: string,
  ) {
    return this.mealsService.listToday(user.userId, date);
  }

  @Get('favorites')
  async getFavorites(@CurrentUser() user: { userId: string }) {
    return this.mealsService.listFavorites(user.userId);
  }

  @Post('logs')
  async createLog(
    @CurrentUser() user: { userId: string },
    @Body(new ZodValidationPipe(createMealLogSchema)) body: CreateMealLogInput,
  ) {
    return this.mealsService.createLog(user.userId, body);
  }

  @Patch('logs/:mealLogId')
  async updateLog(
    @CurrentUser() user: { userId: string },
    @Param('mealLogId') mealLogId: string,
    @Body(new ZodValidationPipe(updateMealLogSchema)) body: UpdateMealLogInput,
  ) {
    return this.mealsService.updateLog(user.userId, mealLogId, body);
  }

  @Delete('logs/:mealLogId')
  async deleteLog(
    @CurrentUser() user: { userId: string },
    @Param('mealLogId') mealLogId: string,
  ) {
    return this.mealsService.deleteLog(user.userId, mealLogId);
  }

  @Delete('items/:mealItemId')
  async deleteItem(
    @CurrentUser() user: { userId: string },
    @Param('mealItemId') mealItemId: string,
  ) {
    return this.mealsService.deleteItem(user.userId, mealItemId);
  }

  @Post('logs/:mealLogId/duplicate')
  async duplicateLog(
    @CurrentUser() user: { userId: string },
    @Param('mealLogId') mealLogId: string,
  ) {
    return this.mealsService.duplicateLog(user.userId, mealLogId);
  }

  @Post('logs/:mealLogId/favorite')
  async saveFavorite(
    @CurrentUser() user: { userId: string },
    @Param('mealLogId') mealLogId: string,
  ) {
    return this.mealsService.saveFavorite(user.userId, mealLogId);
  }
}
