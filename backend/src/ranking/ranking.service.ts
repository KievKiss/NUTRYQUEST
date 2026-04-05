import { Injectable } from '@nestjs/common';
import { RankingScope } from '@prisma/client';
import { resolvePublicAvatarUrl } from '../common/utils/avatar.utils';
import { getWeekRange, toDateOnly } from '../common/utils/date.utils';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RankingService {
  constructor(private readonly prisma: PrismaService) {}

  async getFriendsRanking(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
      where: { userId },
      include: {
        friend: {
          select: { id: true, fullName: true, nickname: true, avatarUrl: true },
        },
      },
    });

    const participants = [
      userId,
      ...friendships.map((friendship) => friendship.friendId),
    ];

    const ranking = await this.buildRanking(participants);
    await this.persistSnapshot(RankingScope.FRIENDS, ranking, userId);

    return ranking;
  }

  async getGlobalRanking(limit = 10) {
    const users = await this.prisma.user.findMany({
      select: { id: true },
    });
    const ranking = await this.buildRanking(users.map((user) => user.id));
    const limited = ranking.slice(0, limit);

    await this.persistSnapshot(RankingScope.GLOBAL, limited);

    return limited;
  }

  private async buildRanking(userIds: string[]) {
    const [users, scores] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: userIds } },
        select: {
          id: true,
          fullName: true,
          nickname: true,
          avatarUrl: true,
          scoreBalanceAdjustment: true,
        },
      }),
      this.prisma.dailyScore.findMany({
        where: { userId: { in: userIds } },
        select: {
          userId: true,
          score: true,
          streakCount: true,
          date: true,
        },
        orderBy: { date: 'desc' },
      }),
    ]);

    const scoreMap = new Map<string, { total: number; streak: number }>();

    for (const score of scores) {
      const existing = scoreMap.get(score.userId) ?? { total: 0, streak: 0 };
      scoreMap.set(score.userId, {
        total: existing.total + score.score,
        streak: existing.streak || score.streakCount,
      });
    }

    return users
      .map((user) => ({
        userId: user.id,
        user: {
          id: user.id,
          name: user.fullName,
          nickname: user.nickname ?? null,
          avatar: resolvePublicAvatarUrl(user.avatarUrl),
        },
        score: Math.max(0, (scoreMap.get(user.id)?.total ?? 0) + user.scoreBalanceAdjustment),
        streak: scoreMap.get(user.id)?.streak ?? 0,
      }))
      .sort((a, b) => b.score - a.score || b.streak - a.streak || a.user.name.localeCompare(b.user.name))
      .map((entry, index) => ({
        rank: index + 1,
        user: entry.user,
        score: entry.score,
        streak: entry.streak,
      }));
  }

  private async persistSnapshot(
    scope: RankingScope,
    ranking: Array<{ rank: number; user: { id: string }; score: number; streak: number }>,
    referenceUserId?: string,
  ) {
    const today = toDateOnly(new Date());
    const { start, end } = getWeekRange(today);

    await Promise.all(
      ranking.map((entry) =>
        this.prisma.rankingSnapshot.upsert({
          where: {
            scope_referenceUserId_userId_periodStart_periodEnd: {
              scope,
              referenceUserId: referenceUserId ?? 'GLOBAL',
              userId: entry.user.id,
              periodStart: start,
              periodEnd: end,
            },
          },
          update: {
            score: entry.score,
            streak: entry.streak,
            rank: entry.rank,
          },
          create: {
            scope,
            referenceUserId: referenceUserId ?? 'GLOBAL',
            userId: entry.user.id,
            periodStart: start,
            periodEnd: end,
            score: entry.score,
            streak: entry.streak,
            rank: entry.rank,
          },
        }),
      ),
    );
  }
}
