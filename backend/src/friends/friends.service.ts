import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { FriendRequestStatus } from '@prisma/client';
import { resolvePublicAvatarUrl } from '../common/utils/avatar.utils';
import { PrismaService } from '../prisma/prisma.service';
import { SendFriendRequestInput } from './dto/send-friend-request.schema';

@Injectable()
export class FriendsService {
  constructor(private readonly prisma: PrismaService) {}

  async listFriends(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
      where: { userId },
      include: {
        friend: {
          select: {
            id: true,
            fullName: true,
            nickname: true,
            friendCode: true,
            avatarUrl: true,
            scoreBalanceAdjustment: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const scoreMap = await this.buildScoreMap(friendships.map((friendship) => friendship.friendId));

    return friendships.map((friendship) => {
      const metrics = scoreMap.get(friendship.friendId) ?? { score: 0, streak: 0 };

      return {
        id: friendship.friend.id,
        name: friendship.friend.fullName,
        nickname: friendship.friend.nickname ?? null,
        friendCode: friendship.friend.friendCode,
        avatar: resolvePublicAvatarUrl(friendship.friend.avatarUrl),
        score: metrics.score,
        streak: metrics.streak,
        status: 'accepted',
      };
    });
  }

  async listRequests(userId: string) {
    const [sent, received] = await Promise.all([
      this.prisma.friendRequest.findMany({
        where: {
          requesterId: userId,
          status: FriendRequestStatus.PENDING,
        },
        include: {
          receiver: {
            select: {
              id: true,
              fullName: true,
              nickname: true,
              friendCode: true,
              avatarUrl: true,
              scoreBalanceAdjustment: true,
            },
          },
        },
      }),
      this.prisma.friendRequest.findMany({
        where: {
          receiverId: userId,
          status: FriendRequestStatus.PENDING,
        },
        include: {
          requester: {
            select: {
              id: true,
              fullName: true,
              nickname: true,
              friendCode: true,
              avatarUrl: true,
              scoreBalanceAdjustment: true,
            },
          },
        },
      }),
    ]);

    const relatedUserIds = Array.from(
      new Set([
        ...sent.map((entry) => entry.receiver.id),
        ...received.map((entry) => entry.requester.id),
      ]),
    );
    const scoreMap = await this.buildScoreMap(relatedUserIds);

    return {
      sent: sent.map((entry) => {
        const metrics = scoreMap.get(entry.receiver.id) ?? { score: 0, streak: 0 };

        return {
          id: entry.id,
          user: {
            id: entry.receiver.id,
            name: entry.receiver.fullName,
            nickname: entry.receiver.nickname ?? null,
            friendCode: entry.receiver.friendCode,
            avatar: resolvePublicAvatarUrl(entry.receiver.avatarUrl),
            score: metrics.score,
            streak: metrics.streak,
          },
          status: 'pending_sent',
          createdAt: entry.createdAt.toISOString(),
        };
      }),
      received: received.map((entry) => {
        const metrics = scoreMap.get(entry.requester.id) ?? { score: 0, streak: 0 };

        return {
          id: entry.id,
          user: {
            id: entry.requester.id,
            name: entry.requester.fullName,
            nickname: entry.requester.nickname ?? null,
            friendCode: entry.requester.friendCode,
            avatar: resolvePublicAvatarUrl(entry.requester.avatarUrl),
            score: metrics.score,
            streak: metrics.streak,
          },
          status: 'pending_received',
          createdAt: entry.createdAt.toISOString(),
        };
      }),
    };
  }

  async searchUsers(userId: string, query: string) {
    const normalizedQuery = query.trim();

    if (!normalizedQuery) {
      return [];
    }

    const [friendships, pendingRequests] = await Promise.all([
      this.prisma.friendship.findMany({
        where: { userId },
        select: { friendId: true },
      }),
      this.prisma.friendRequest.findMany({
        where: {
          OR: [
            { requesterId: userId, status: FriendRequestStatus.PENDING },
            { receiverId: userId, status: FriendRequestStatus.PENDING },
          ],
        },
        select: {
          requesterId: true,
          receiverId: true,
        },
      }),
    ]);

    const excludedUserIds = new Set<string>([userId]);

    friendships.forEach((friendship) => excludedUserIds.add(friendship.friendId));
    pendingRequests.forEach((request) => {
      excludedUserIds.add(request.requesterId);
      excludedUserIds.add(request.receiverId);
    });

    const users = await this.prisma.user.findMany({
      where: {
        id: {
          notIn: Array.from(excludedUserIds),
        },
        OR: [
          {
            friendCode: {
              equals: normalizedQuery.toUpperCase(),
              mode: 'insensitive',
            },
          },
          {
            nickname: {
              contains: normalizedQuery,
              mode: 'insensitive',
            },
          },
          {
            fullName: {
              contains: normalizedQuery,
              mode: 'insensitive',
            },
          },
        ],
      },
      select: {
        id: true,
        fullName: true,
        nickname: true,
        friendCode: true,
        avatarUrl: true,
        scoreBalanceAdjustment: true,
      },
      orderBy: [{ nickname: 'asc' }, { fullName: 'asc' }],
      take: 8,
    });

    const scoreMap = await this.buildScoreMap(users.map((entry) => entry.id));

    return users
      .map((entry) => {
        const metrics = scoreMap.get(entry.id) ?? { score: 0, streak: 0 };

        return {
          id: entry.id,
          name: entry.fullName,
          nickname: entry.nickname ?? null,
          friendCode: entry.friendCode,
          avatar: resolvePublicAvatarUrl(entry.avatarUrl),
          score: metrics.score,
          streak: metrics.streak,
        };
      })
      .sort((left, right) => {
        const leftExactCode = left.friendCode.toLowerCase() === normalizedQuery.toLowerCase();
        const rightExactCode = right.friendCode.toLowerCase() === normalizedQuery.toLowerCase();

        if (leftExactCode !== rightExactCode) {
          return leftExactCode ? -1 : 1;
        }

        return (left.nickname ?? left.name).localeCompare(right.nickname ?? right.name);
      });
  }

  async sendRequest(userId: string, input: SendFriendRequestInput) {
    const receiver = await this.resolveTargetUser(input);

    if (!receiver) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'Nenhum usuario encontrado com esse criterio.',
      });
    }

    if (receiver.id === userId) {
      throw new BadRequestException({
        code: 'CANNOT_ADD_SELF',
        message: 'Voce nao pode se adicionar como amigo.',
      });
    }

    const [friendship, pending] = await Promise.all([
      this.prisma.friendship.findFirst({
        where: {
          OR: [
            { userId, friendId: receiver.id },
            { userId: receiver.id, friendId: userId },
          ],
        },
      }),
      this.prisma.friendRequest.findFirst({
        where: {
          OR: [
            { requesterId: userId, receiverId: receiver.id, status: FriendRequestStatus.PENDING },
            { requesterId: receiver.id, receiverId: userId, status: FriendRequestStatus.PENDING },
          ],
        },
      }),
    ]);

    if (friendship) {
      throw new BadRequestException({
        code: 'ALREADY_FRIENDS',
        message: 'Voces ja sao amigos.',
      });
    }

    if (pending?.requesterId === receiver.id && pending.receiverId === userId) {
      return this.acceptRequest(userId, pending.id);
    }

    if (pending) {
      throw new BadRequestException({
        code: 'REQUEST_ALREADY_SENT',
        message: 'Ja existe uma solicitacao pendente entre esses usuarios.',
      });
    }

    const request = await this.prisma.friendRequest.create({
      data: {
        requesterId: userId,
        receiverId: receiver.id,
      },
    });

    return {
      id: request.id,
      sent: true,
    };
  }

  async acceptRequest(userId: string, requestId: string) {
    const request = await this.prisma.friendRequest.findFirst({
      where: {
        id: requestId,
        receiverId: userId,
        status: FriendRequestStatus.PENDING,
      },
    });

    if (!request) {
      throw new NotFoundException({
        code: 'FRIEND_REQUEST_NOT_FOUND',
        message: 'Solicitacao de amizade nao encontrada.',
      });
    }

    await this.prisma.$transaction([
      this.prisma.friendRequest.update({
        where: { id: request.id },
        data: {
          status: FriendRequestStatus.ACCEPTED,
          respondedAt: new Date(),
        },
      }),
      this.prisma.friendship.upsert({
        where: { userId_friendId: { userId: request.requesterId, friendId: request.receiverId } },
        update: {},
        create: { userId: request.requesterId, friendId: request.receiverId },
      }),
      this.prisma.friendship.upsert({
        where: { userId_friendId: { userId: request.receiverId, friendId: request.requesterId } },
        update: {},
        create: { userId: request.receiverId, friendId: request.requesterId },
      }),
    ]);

    return {
      accepted: true,
    };
  }

  async rejectRequest(userId: string, requestId: string) {
    const request = await this.prisma.friendRequest.findFirst({
      where: {
        id: requestId,
        receiverId: userId,
        status: FriendRequestStatus.PENDING,
      },
    });

    if (!request) {
      throw new NotFoundException({
        code: 'FRIEND_REQUEST_NOT_FOUND',
        message: 'Solicitacao de amizade nao encontrada.',
      });
    }

    await this.prisma.friendRequest.update({
      where: { id: request.id },
      data: {
        status: FriendRequestStatus.REJECTED,
        respondedAt: new Date(),
      },
    });

    return {
      rejected: true,
    };
  }

  async removeFriend(userId: string, friendId: string) {
    await this.prisma.$transaction([
      this.prisma.friendship.deleteMany({
        where: {
          OR: [
            { userId, friendId },
            { userId: friendId, friendId: userId },
          ],
        },
      }),
      this.prisma.friendRequest.updateMany({
        where: {
          OR: [
            { requesterId: userId, receiverId: friendId, status: FriendRequestStatus.PENDING },
            { requesterId: friendId, receiverId: userId, status: FriendRequestStatus.PENDING },
          ],
        },
        data: {
          status: FriendRequestStatus.CANCELED,
          respondedAt: new Date(),
        },
      }),
    ]);

    return {
      removed: true,
    };
  }

  private async resolveTargetUser(input: SendFriendRequestInput) {
    if (input.targetUserId) {
      return this.prisma.user.findUnique({
        where: { id: input.targetUserId },
      });
    }

    if (input.friendCode) {
      return this.prisma.user.findFirst({
        where: {
          friendCode: {
            equals: input.friendCode.trim(),
            mode: 'insensitive',
          },
        },
      });
    }

    if (input.email) {
      return this.prisma.user.findUnique({
        where: { email: input.email.toLowerCase() },
      });
    }

    return null;
  }

  private async buildScoreMap(userIds: string[]) {
    if (userIds.length === 0) {
      return new Map<string, { score: number; streak: number }>();
    }

    const uniqueUserIds = Array.from(new Set(userIds));
    const [users, scores] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: uniqueUserIds } },
        select: { id: true, scoreBalanceAdjustment: true },
      }),
      this.prisma.dailyScore.findMany({
        where: { userId: { in: uniqueUserIds } },
        select: { userId: true, score: true, streakCount: true, date: true },
        orderBy: { date: 'desc' },
      }),
    ]);

    const adjustments = new Map(users.map((entry) => [entry.id, entry.scoreBalanceAdjustment]));
    const scoreMap = new Map<string, { score: number; streak: number }>();

    for (const userId of uniqueUserIds) {
      scoreMap.set(userId, {
        score: Math.max(0, adjustments.get(userId) ?? 0),
        streak: 0,
      });
    }

    for (const entry of scores) {
      const current = scoreMap.get(entry.userId) ?? { score: 0, streak: 0 };
      scoreMap.set(entry.userId, {
        score: Math.max(0, current.score + entry.score),
        streak: current.streak || entry.streakCount,
      });
    }

    return scoreMap;
  }
}
