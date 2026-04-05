import { existsSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { join } from 'node:path';

export const UPLOADS_ROOT_DIR = join(process.cwd(), 'uploads');
export const AVATAR_UPLOAD_DIR = join(UPLOADS_ROOT_DIR, 'avatars');
export const AVATAR_PUBLIC_PREFIX = '/uploads/avatars';

export function buildManagedAvatarPath(filename: string) {
  return `${AVATAR_PUBLIC_PREFIX}/${filename}`;
}

export function resolvePublicAvatarUrl(avatarUrl?: string | null) {
  if (!avatarUrl) {
    return null;
  }

  if (/^https?:\/\//i.test(avatarUrl)) {
    return avatarUrl;
  }

  const appUrl = (process.env.APP_URL ?? 'http://localhost:3001').replace(/\/$/, '');
  const normalizedPath = avatarUrl.startsWith('/') ? avatarUrl : `/${avatarUrl}`;

  return `${appUrl}${normalizedPath}`;
}

export async function deleteManagedAvatarFile(avatarUrl?: string | null) {
  if (!avatarUrl?.startsWith(`${AVATAR_PUBLIC_PREFIX}/`)) {
    return;
  }

  const fileName = avatarUrl.slice(`${AVATAR_PUBLIC_PREFIX}/`.length);
  const filePath = join(AVATAR_UPLOAD_DIR, fileName);

  if (!existsSync(filePath)) {
    return;
  }

  await unlink(filePath).catch(() => undefined);
}
