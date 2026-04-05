import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CompleteOnboardingInput,
  completeOnboardingSchema,
} from './dto/complete-onboarding.schema';
import {
  UpdateMealTemplatesInput,
  updateMealTemplatesSchema,
} from './dto/update-meal-templates.schema';
import { OnboardingService } from './onboarding.service';

@Controller('onboarding')
@UseGuards(JwtAuthGuard)
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Get('status')
  async getStatus(@CurrentUser() user: { userId: string }) {
    return this.onboardingService.getStatus(user.userId);
  }

  @Post('complete')
  async complete(
    @CurrentUser() user: { userId: string },
    @Body(new ZodValidationPipe(completeOnboardingSchema)) body: CompleteOnboardingInput,
  ) {
    return this.onboardingService.complete(user.userId, body);
  }

  @Put('meal-templates')
  async updateMealTemplates(
    @CurrentUser() user: { userId: string },
    @Body(new ZodValidationPipe(updateMealTemplatesSchema)) body: UpdateMealTemplatesInput,
  ) {
    return this.onboardingService.updateMealTemplates(user.userId, body);
  }
}
