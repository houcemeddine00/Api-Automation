import { z } from 'zod';

// Strict: any extra field, such as password, fails the parse.
export const userSchema = z.strictObject({
  id: z.string().min(1),
  email: z.email(),
  name: z.string(),
  createdAt: z.iso.datetime(),
});

export type User = z.infer<typeof userSchema>;
