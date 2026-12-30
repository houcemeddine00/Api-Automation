import { env, roles } from '../../src/config/env';
import { permissions } from '../../src/data/permissions';
import { buildUser } from '../../src/data/user.factory';
import { expect, test } from '../../src/fixtures/api.fixture';
import { loginResponseSchema } from '../../src/responses/auth.response';
import { expectError } from '../support/expect-error';

const loginIds = { admin: 'AUTH-01', viewer: 'AUTH-02' };

test.describe('POST auth/login', { tag: '@regression' }, () => {
  for (const role of roles) {
    test(`${loginIds[role]} ${role} logs in`, { tag: '@smoke' }, async ({ authClient }) => {
      const response = await authClient.login(env.credentials[role]);

      expect(response.status()).toBe(permissions.login[role]);
      loginResponseSchema.parse(await response.json());
    });
  }

  test('AUTH-03 wrong password returns 401', async ({ authClient, createUser }) => {
    const { user } = await createUser();

    const response = await authClient.login({ email: user.email, password: 'wrong-password' });

    await expectError(response, 401);
  });

  test('AUTH-04 unknown email returns 401', async ({ authClient }) => {
    const { email, password } = buildUser();

    const response = await authClient.login({ email, password });

    await expectError(response, 401);
  });

  test('AUTH-05 missing email returns 400', async ({ authClient }) => {
    const { password } = buildUser();

    const response = await authClient.login({ password });

    await expectError(response, 400);
  });

  test('AUTH-06 missing password returns 400', async ({ authClient }) => {
    const { email } = buildUser();

    const response = await authClient.login({ email });

    await expectError(response, 400);
  });

  test('AUTH-07 invalid email format returns 400', async ({ authClient }) => {
    const { password } = buildUser();

    const response = await authClient.login({ email: 'not-an-email', password });

    await expectError(response, 400);
  });
});
