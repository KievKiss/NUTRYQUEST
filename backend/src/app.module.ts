import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PrismaModule } from './prisma/prisma.module';
import { OnboardingModule } from './onboarding/onboarding.module';
import { DietsModule } from './diets/diets.module';
import { FoodsModule } from './foods/foods.module';
import { MealsModule } from './meals/meals.module';
import { ProgressModule } from './progress/progress.module';
import { GamificationModule } from './gamification/gamification.module';
import { FriendsModule } from './friends/friends.module';
import { RankingModule } from './ranking/ranking.module';
import { validateEnvironment } from './common/utils/env.utils';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    OnboardingModule,
    DietsModule,
    FoodsModule,
    MealsModule,
    ProgressModule,
    GamificationModule,
    FriendsModule,
    RankingModule,
  ],
})
export class AppModule {}
