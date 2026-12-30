import { z } from 'zod';

export const errorSchema = z.strictObject({
  statusCode: z.number().int(),
  message: z.string().min(1),
  details: z.unknown().optional(),
});
