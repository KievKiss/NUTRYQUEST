import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { DietsService } from './diets.service';
import { SelectDietInput, selectDietSchema } from './diets.schemas';

@Controller('diets')
@UseGuards(JwtAuthGuard)
export class DietsController {
  constructor(private readonly dietsService: DietsService) {}

  @Get('options')
  async getOptions(@CurrentUser() user: { userId: string }) {
    return this.dietsService.getOptions(user.userId);
  }

  @Get('current')
  async getCurrent(@CurrentUser() user: { userId: string }) {
    return this.dietsService.getCurrent(user.userId);
  }

  @Post('select')
  async select(
    @CurrentUser() user: { userId: string },
    @Body(new ZodValidationPipe(selectDietSchema)) body: SelectDietInput,
  ) {
    return this.dietsService.selectDiet(user.userId, body);
  }
}
