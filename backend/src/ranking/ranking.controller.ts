import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RankingService } from './ranking.service';

@Controller('ranking')
@UseGuards(JwtAuthGuard)
export class RankingController {
  constructor(private readonly rankingService: RankingService) {}

  @Get('friends')
  async getFriendsRanking(@CurrentUser() user: { userId: string }) {
    return this.rankingService.getFriendsRanking(user.userId);
  }

  @Get('global')
  async getGlobalRanking(@Query('limit') limit = '10') {
    return this.rankingService.getGlobalRanking(Number(limit));
  }
}
