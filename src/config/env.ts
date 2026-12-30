import { config } from 'dotenv';
import { z } from 'zod';

config({ quiet: true });

export const roles = ['admin', 'viewer'] as const;
export type Role = (typeof roles)[number];

const result = z
  .object({
    API_BASE_URL: z.url(),
    USE_MOCK_API: z.enum(['true', 'false']),
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD: z.string().min(1),
    VIEWER_EMAIL: z.email(),
    VIEWER_PASSWORD: z.string().min(1),
  })
  .safeParse(process.env);

if (!result.success) {
  throw new Error(
    `Invalid environment variables. Copy .env.example to .env.\n${z.prettifyError(result.error)}`,
  );
}

const vars = result.data;

const credentials: Record<Role, { email: string; password: string }> = {
  admin: { email: vars.ADMIN_EMAIL, password: vars.ADMIN_PASSWORD },
  viewer: { email: vars.VIEWER_EMAIL, password: vars.VIEWER_PASSWORD },
};

export const env = {
  // Without the trailing slash, relative client paths would replace "/api".
  baseUrl: vars.API_BASE_URL.replace(/\/*$/, '/'),
  useMockApi: vars.USE_MOCK_API === 'true',
  credentials,
};
