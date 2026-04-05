import { Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateUserFoodInput,
  ListUserFoodsQuery,
  UpdateUserFoodInput,
  createUserFoodSchema,
  listUserFoodsQuerySchema,
  updateUserFoodSchema,
} from './dto/food.schemas';
import { UserFoodsService } from './user-foods.service';

@Controller('user-foods')
@UseGuards(JwtAuthGuard)
export class UserFoodsController {
  constructor(private readonly userFoodsService: UserFoodsService) {}

  @Get()
  async list(
    @CurrentUser() user: { userId: string },
    @Query(new ZodValidationPipe(listUserFoodsQuerySchema)) query: ListUserFoodsQuery,
  ) {
    return this.userFoodsService.list(user.userId, query.search, query.page, query.pageSize);
  }

  @Get(':id')
  async getById(@CurrentUser() user: { userId: string }, @Param('id') id: string) {
    return this.userFoodsService.getById(user.userId, id);
  }

  @Post()
  async create(
    @CurrentUser() user: { userId: string },
    @Body(new ZodValidationPipe(createUserFoodSchema)) body: CreateUserFoodInput,
  ) {
    return this.userFoodsService.create(user.userId, body);
  }

  @Put(':id')
  async update(
    @CurrentUser() user: { userId: string },
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateUserFoodSchema)) body: UpdateUserFoodInput,
  ) {
    return this.userFoodsService.update(user.userId, id, body);
  }

  @Delete(':id')
  async remove(@CurrentUser() user: { userId: string }, @Param('id') id: string) {
    return this.userFoodsService.remove(user.userId, id);
  }
}
