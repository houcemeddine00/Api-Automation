import { randomUUID } from 'node:crypto';
import { buildUser } from '../../src/data/user.factory';
import { expect, test } from '../../src/fixtures/api.fixture';
import { userSchema } from '../../src/responses/user.response';
import { expectError } from '../support/expect-error';

const invalidCreates = [
  { title: 'VAL-01 create without email', overrides: { email: undefined } },
  { title: 'VAL-02 create without name', overrides: { name: undefined } },
  { title: 'VAL-03 create without password', overrides: { password: undefined } },
  { title: 'VAL-04 create with invalid email format', overrides: { email: 'not-an-email' } },
  { title: 'VAL-05 create with empty name', overrides: { name: '' } },
  { title: 'VAL-06 create with 7-character password', overrides: { password: '1234567' } },
];

const invalidUpdates = [
  { title: 'VAL-08 update without name', data: {} },
  { title: 'VAL-09 update with empty name', data: { name: '' } },
];

test.describe('Users validation', { tag: '@regression' }, () => {
  for (const { title, overrides } of invalidCreates) {
    test(`${title} returns 400`, async ({ usersClient }) => {
      await expectError(await usersClient.admin.create(buildUser(overrides)), 400);
    });
  }

  test('VAL-07 create with an existing email returns 409', async ({ usersClient, createUser }) => {
    const { user } = await createUser();

    const response = await usersClient.admin.create(buildUser({ email: user.email }));

    await expectError(response, 409);
    const getResponse = await usersClient.admin.getById(user.id);
    expect(getResponse.status()).toBe(200);
    expect(userSchema.parse(await getResponse.json())).toEqual(user);
  });

  for (const { title, data } of invalidUpdates) {
    test(`${title} returns 400`, async ({ usersClient, createUser }) => {
      const { user } = await createUser();

      await expectError(await usersClient.admin.update(user.id, data), 400);

      const getResponse = await usersClient.admin.getById(user.id);
      expect(getResponse.status()).toBe(200);
      expect(userSchema.parse(await getResponse.json())).toEqual(user);
    });
  }

  test('VAL-10 400 is checked before 409', async ({ usersClient, createUser }) => {
    const { user } = await createUser();
    const data = buildUser({ email: user.email, name: undefined });

    await expectError(await usersClient.admin.create(data), 400);
  });

  test('VAL-11 404 is checked before 400', async ({ usersClient }) => {
    await expectError(await usersClient.admin.update(randomUUID(), {}), 404);
  });
});
