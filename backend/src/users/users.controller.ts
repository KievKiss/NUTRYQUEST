import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UsersService } from './users.service';
import { UpdateProfileInput, updateProfileSchema } from './users.schemas';

const MAX_AVATAR_FILE_SIZE = 5 * 1024 * 1024;
const allowedAvatarMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const avatarExtensionsByMimeType: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

type UploadedAvatarFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me/bootstrap')
  async getBootstrap(@CurrentUser() user: { userId: string }) {
    return this.usersService.getBootstrap(user.userId);
  }

  @Patch('me/profile')
  async updateProfile(
    @CurrentUser() user: { userId: string },
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ) {
    return this.usersService.updateProfile(user.userId, body);
  }

  @Post('me/avatar')
  @UseInterceptors(
    FileInterceptor('avatar', {
      limits: {
        fileSize: MAX_AVATAR_FILE_SIZE,
      },
    }),
  )
  async uploadAvatar(
    @CurrentUser() user: { userId: string },
    @UploadedFile() file?: UploadedAvatarFile,
  ) {
    if (!file) {
      throw new BadRequestException({
        code: 'AVATAR_FILE_REQUIRED',
        message: 'Selecione uma imagem para enviar.',
      });
    }

    if (!allowedAvatarMimeTypes.has(file.mimetype)) {
      throw new BadRequestException({
        code: 'INVALID_AVATAR_FILE_TYPE',
        message: 'Envie uma imagem JPG, PNG ou WEBP.',
      });
    }

    const extension =
      avatarExtensionsByMimeType[file.mimetype] || extname(file.originalname).toLowerCase() || '.jpg';

    return this.usersService.uploadAvatar(user.userId, {
      originalName: file.originalname,
      mimeType: file.mimetype,
      extension,
      generatedFileName: `${randomUUID()}${extension}`,
      buffer: file.buffer,
    });
  }

  @Delete('me')
  async deleteAccount(@CurrentUser() user: { userId: string }) {
    return this.usersService.deleteAccount(user.userId);
  }
}
