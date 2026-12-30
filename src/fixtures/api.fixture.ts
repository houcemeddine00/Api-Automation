import { test as base } from '@playwright/test';
import { z } from 'zod';
import { AuthClient } from '../clients/auth.client';
import type { ApiCall } from '../clients/base.client';
import { UsersClient } from '../clients/users.client';
import { env, type Role } from '../config/env';
import { buildUser } from '../data/user.factory';
import { loginResponseSchema } from '../responses/auth.response';
import { type User, userSchema } from '../responses/user.response';

interface TestFixtures {
  apiLog: ApiCall[];
  authClient: AuthClient;
  usersClient: Record<Role | 'anonymous', UsersClient>;
  /** Creates a user as admin, for tests that need an existing one. */
  createUser: () => Promise<{ user: User; password: string }>;
}

interface WorkerFixtures {
  tokens: Record<Role, string>;
}

const createdUser = z.object({ id: z.string() });

function maskSecrets(key: string, value: unknown): unknown {
  return /^(password|token)$/i.test(key) ? '***' : value;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  tokens: [
    async ({ playwright }, use) => {
      const request = await playwright.request.newContext({ baseURL: env.baseUrl });
      const authClient = new AuthClient(request, []);
      const login = async (role: Role) => {
        const response = await authClient.login(env.credentials[role]);
        if (!response.ok()) throw new Error(`Login as ${role} failed: ${response.status()}`);
        return loginResponseSchema.parse(await response.json()).token;
      };
      const tokens = { admin: await login('admin'), viewer: await login('viewer') };
      await request.dispose();
      await use(tokens);
    },
    { scope: 'worker' },
  ],

  apiLog: async ({}, use, testInfo) => {
    const log: ApiCall[] = [];
    await use(log);
    if (testInfo.status !== testInfo.expectedStatus) {
      await testInfo.attach('api-calls', {
        body: JSON.stringify(log, maskSecrets, 2),
        contentType: 'application/json',
      });
    }
  },

  authClient: async ({ request, apiLog }, use) => {
    await use(new AuthClient(request, apiLog));
  },

  usersClient: async ({ request, apiLog, tokens }, use) => {
    const admin = new UsersClient(request, apiLog, tokens.admin);
    await use({
      admin,
      viewer: new UsersClient(request, apiLog, tokens.viewer),
      anonymous: new UsersClient(request, apiLog),
    });

    // Reading the log also finds users created by a request that should have been rejected.
    const createdIds = apiLog
      .filter((call) => call.method === 'POST' && call.url.endsWith('/users'))
      .map((call) => createdUser.safeParse(call.responseBody).data?.id)
      .filter((id) => id !== undefined);
    for (const id of createdIds) {
      const response = await admin.delete(id);
      if (![204, 404].includes(response.status())) {
        throw new Error(`Cleanup of user ${id} failed: ${response.status()}`);
      }
    }
  },

  createUser: async ({ usersClient }, use) => {
    await use(async () => {
      const data = buildUser();
      const response = await usersClient.admin.create(data);
      if (!response.ok()) throw new Error(`Creating a test user failed: ${response.status()}`);
      return { user: userSchema.parse(await response.json()), password: data.password };
    });
  },
});

export { expect } from '@playwright/test';
