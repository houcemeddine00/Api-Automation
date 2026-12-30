import { randomUUID } from 'node:crypto';
import { buildUser } from '../../src/data/user.factory';
import { expect, test } from '../../src/fixtures/api.fixture';
import { loginResponseSchema } from '../../src/responses/auth.response';
import { userSchema } from '../../src/responses/user.response';
import { expectError } from '../support/expect-error';

test.describe('Users CRUD', { tag: '@regression' }, () => {
  test('CRUD-01 create a user', { tag: '@smoke' }, async ({ usersClient }) => {
    const data = buildUser();

    const response = await usersClient.admin.create(data);

    expect(response.status()).toBe(201);
    const created = userSchema.parse(await response.json());
    expect(created).toMatchObject({ email: data.email, name: data.name });

    const getResponse = await usersClient.admin.getById(created.id);
    expect(getResponse.status()).toBe(200);
    expect(userSchema.parse(await getResponse.json())).toEqual(created);
  });

  test('CRUD-02 get a user by id', { tag: '@smoke' }, async ({ usersClient, createUser }) => {
    const { user } = await createUser();

    const response = await usersClient.admin.getById(user.id);

    expect(response.status()).toBe(200);
    expect(userSchema.parse(await response.json())).toEqual(user);
  });

  test('CRUD-03 update only the name', { tag: '@smoke' }, async ({ usersClient, createUser }) => {
    const { user } = await createUser();
    const expected = { ...user, name: buildUser().name };

    const response = await usersClient.admin.update(user.id, { name: expected.name });

    expect(response.status()).toBe(200);
    expect(userSchema.parse(await response.json())).toEqual(expected);

    const getResponse = await usersClient.admin.getById(user.id);
    expect(getResponse.status()).toBe(200);
    expect(userSchema.parse(await getResponse.json())).toEqual(expected);
  });

  test('CRUD-04 delete a user', { tag: '@smoke' }, async ({ usersClient, createUser }) => {
    const { user } = await createUser();

    const response = await usersClient.admin.delete(user.id);

    expect(response.status()).toBe(204);
    expect(await response.text()).toBe('');
    await expectError(await usersClient.admin.getById(user.id), 404);
  });

  test('CRUD-05 get an unknown id returns 404', async ({ usersClient }) => {
    await expectError(await usersClient.admin.getById(randomUUID()), 404);
  });

  test('CRUD-06 update an unknown id returns 404', async ({ usersClient }) => {
    const { name } = buildUser();

    await expectError(await usersClient.admin.update(randomUUID(), { name }), 404);
  });

  test('CRUD-07 delete an unknown id returns 404', async ({ usersClient }) => {
    await expectError(await usersClient.admin.delete(randomUUID()), 404);
  });

  test('CRUD-08 created user can log in', async ({ authClient, createUser }) => {
    const { user, password } = await createUser();

    const response = await authClient.login({ email: user.email, password });

    expect(response.status()).toBe(200);
    loginResponseSchema.parse(await response.json());
  });
});
