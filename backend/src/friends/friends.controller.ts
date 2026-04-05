import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  SendFriendRequestInput,
  sendFriendRequestSchema,
} from './dto/send-friend-request.schema';
import { FriendsService } from './friends.service';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  @Get()
  async listFriends(@CurrentUser() user: { userId: string }) {
    return this.friendsService.listFriends(user.userId);
  }

  @Get('requests')
  async listRequests(@CurrentUser() user: { userId: string }) {
    return this.friendsService.listRequests(user.userId);
  }

  @Get('search')
  async searchUsers(
    @CurrentUser() user: { userId: string },
    @Query('q') query = '',
  ) {
    return this.friendsService.searchUsers(user.userId, query);
  }

  @Post('requests')
  async sendRequest(
    @CurrentUser() user: { userId: string },
    @Body(new ZodValidationPipe(sendFriendRequestSchema)) body: SendFriendRequestInput,
  ) {
    return this.friendsService.sendRequest(user.userId, body);
  }

  @Post('requests/:requestId/accept')
  async acceptRequest(
    @CurrentUser() user: { userId: string },
    @Param('requestId') requestId: string,
  ) {
    return this.friendsService.acceptRequest(user.userId, requestId);
  }

  @Post('requests/:requestId/reject')
  async rejectRequest(
    @CurrentUser() user: { userId: string },
    @Param('requestId') requestId: string,
  ) {
    return this.friendsService.rejectRequest(user.userId, requestId);
  }

  @Delete(':friendId')
  async removeFriend(
    @CurrentUser() user: { userId: string },
    @Param('friendId') friendId: string,
  ) {
    return this.friendsService.removeFriend(user.userId, friendId);
  }
}
