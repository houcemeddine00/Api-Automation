import { z } from 'zod';

export const loginResponseSchema = z.strictObject({ token: z.string().min(1) });
