import { z } from 'zod';

export const sendFriendRequestSchema = z
  .object({
    email: z.string().email().optional(),
    friendCode: z.string().trim().min(3).max(32).optional(),
    targetUserId: z.string().trim().min(1).optional(),
  })
  .refine(
    (value) => Boolean(value.email || value.friendCode || value.targetUserId),
    'Informe um usuario para enviar a solicitacao.',
  );

export type SendFriendRequestInput = z.infer<typeof sendFriendRequestSchema>;
