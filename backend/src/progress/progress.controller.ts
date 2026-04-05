import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateWeightLogInput,
  createWeightLogSchema,
} from './dto/create-weight-log.schema';
import { ProgressService } from './progress.service';

@Controller('progress')
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(private readonly progressService: ProgressService) {}

  @Get('daily')
  async getDaily(
    @CurrentUser() user: { userId: string },
    @Query('date') date?: string,
  ) {
    return this.progressService.getDaily(user.userId, date);
  }

  @Get('weekly')
  async getWeekly(
    @CurrentUser() user: { userId: string },
    @Query('startDate') startDate?: string,
  ) {
    return this.progressService.getWeekly(user.userId, startDate);
  }

  @Get('monthly')
  async getMonthly(
    @CurrentUser() user: { userId: string },
    @Query('month') month?: string,
  ) {
    return this.progressService.getMonthly(user.userId, month);
  }

  @Get('weight-logs')
  async getWeightLogs(@CurrentUser() user: { userId: string }) {
    return this.progressService.listWeightLogs(user.userId);
  }

  @Post('weight-logs')
  async createWeightLog(
    @CurrentUser() user: { userId: string },
    @Body(new ZodValidationPipe(createWeightLogSchema)) body: CreateWeightLogInput,
  ) {
    return this.progressService.createWeightLog(user.userId, body);
  }
}
