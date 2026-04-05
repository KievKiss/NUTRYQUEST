import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const userFoodDetailsInclude = {
  aliases: {
    orderBy: { alias: 'asc' as const },
  },
} satisfies Prisma.UserFoodInclude;

export type UserFoodRecord = Prisma.UserFoodGetPayload<{
  include: typeof userFoodDetailsInclude;
}>;

@Injectable()
export class FoodRepository {
  constructor(private readonly prisma: PrismaService) {}

  async searchUserFoods(params: {
    userId: string;
    normalizedSearch: string;
    rawSearch: string;
    page: number;
    pageSize: number;
  }) {
    const { userId, normalizedSearch, rawSearch, page, pageSize } = params;
    const skip = (page - 1) * pageSize;
    const where = this.buildUserFoodWhere(userId, normalizedSearch, rawSearch);

    const [items, total] = await Promise.all([
      this.prisma.userFood.findMany({
        where,
        include: userFoodDetailsInclude,
        orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }],
        skip,
        take: pageSize * 2,
      }),
      this.prisma.userFood.count({ where }),
    ]);

    return { items, total };
  }

  async listUserFoods(userId: string, page: number, pageSize: number) {
    const skip = (page - 1) * pageSize;

    const [items, total] = await Promise.all([
      this.prisma.userFood.findMany({
        where: { userId },
        include: userFoodDetailsInclude,
        orderBy: [{ updatedAt: 'desc' }, { name: 'asc' }],
        skip,
        take: pageSize,
      }),
      this.prisma.userFood.count({
        where: { userId },
      }),
    ]);

    return { items, total };
  }

  async findUserFoodById(userId: string, id: string) {
    return this.prisma.userFood.findFirst({
      where: { id, userId },
      include: userFoodDetailsInclude,
    });
  }

  async findUserFoodByBarcode(userId: string, barcode: string) {
    return this.prisma.userFood.findFirst({
      where: { userId, barcode },
      include: userFoodDetailsInclude,
    });
  }

  async createUserFood(data: Prisma.UserFoodCreateInput) {
    return this.prisma.userFood.create({
      data,
      include: userFoodDetailsInclude,
    });
  }

  async updateUserFood(id: string, _userId: string, data: Prisma.UserFoodUpdateInput) {
    return this.prisma.userFood.update({
      where: { id },
      data,
      include: userFoodDetailsInclude,
    });
  }

  async deleteUserFood(id: string, _userId: string) {
    return this.prisma.userFood.delete({
      where: { id },
      include: userFoodDetailsInclude,
    });
  }

  private buildUserFoodWhere(
    userId: string,
    normalizedSearch: string,
    rawSearch: string,
  ): Prisma.UserFoodWhereInput {
    if (!normalizedSearch) {
      return { userId };
    }

    return {
      userId,
      OR: [
        {
          normalizedName: {
            contains: normalizedSearch,
          },
        },
        {
          normalizedBrand: {
            contains: normalizedSearch,
          },
        },
        {
          aliases: {
            some: {
              normalizedAlias: {
                contains: normalizedSearch,
              },
            },
          },
        },
        {
          barcode: normalizedSearch.replace(/\s+/g, ''),
        },
        {
          name: {
            contains: rawSearch,
            mode: 'insensitive',
          },
        },
        {
          notes: {
            contains: rawSearch,
            mode: 'insensitive',
          },
        },
      ],
    };
  }
}
