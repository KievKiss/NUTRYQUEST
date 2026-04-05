import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { GamificationService } from './gamification.service';

@Controller('gamification')
@UseGuards(JwtAuthGuard)
export class GamificationController {
  constructor(private readonly gamificationService: GamificationService) {}

  @Get('summary')
  async getSummary(@CurrentUser() user: { userId: string }) {
    return this.gamificationService.getSummary(user.userId);
  }

  @Get('achievements')
  async getAchievements(@CurrentUser() user: { userId: string }) {
    return this.gamificationService.getAchievements(user.userId);
  }

  @Get('history')
  async getHistory(
    @CurrentUser() user: { userId: string },
    @Query('days') days = '30',
  ) {
    return this.gamificationService.getHistory(user.userId, Number(days));
  }
}
