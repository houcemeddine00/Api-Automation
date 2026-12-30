import { randomUUID } from 'node:crypto';
import { roles } from '../../src/config/env';
import { permissions } from '../../src/data/permissions';
import { buildUser } from '../../src/data/user.factory';
import { expect, test } from '../../src/fixtures/api.fixture';
import { userSchema } from '../../src/responses/user.response';
import { expectError } from '../support/expect-error';

const createIds = { admin: 'PERM-01', viewer: 'PERM-02' };
const getIds = { admin: 'PERM-03', viewer: 'PERM-04' };
const updateIds = { admin: 'PERM-05', viewer: 'PERM-06' };
const deleteIds = { admin: 'PERM-07', viewer: 'PERM-08' };

test.describe('Users permissions', { tag: '@regression' }, () => {
  for (const role of roles) {
    const createStatus = permissions.createUser[role];
    test(`${createIds[role]} create as ${role} returns ${createStatus}`, async ({ usersClient }) => {
      const data = buildUser();

      const response = await usersClient[role].create(data);

      if (createStatus === 403) {
        await expectError(response, 403);
        // There is no list endpoint. The email still being free proves nothing was saved.
        expect((await usersClient.admin.create(data)).status()).toBe(201);
      } else {
        expect(response.status()).toBe(createStatus);
        const created = userSchema.parse(await response.json());
        const getResponse = await usersClient.admin.getById(created.id);
        expect(getResponse.status()).toBe(200);
        expect(userSchema.parse(await getResponse.json())).toEqual(created);
      }
    });

    const getStatus = permissions.getUser[role];
    test(`${getIds[role]} get as ${role} returns ${getStatus}`, async ({
      usersClient,
      createUser,
    }) => {
      const { user } = await createUser();

      const response = await usersClient[role].getById(user.id);

      expect(response.status()).toBe(getStatus);
      expect(userSchema.parse(await response.json())).toEqual(user);
    });

    const updateStatus = permissions.updateUser[role];
    test(`${updateIds[role]} update as ${role} returns ${updateStatus}`, async ({
      usersClient,
      createUser,
    }) => {
      const { user } = await createUser();
      const { name } = buildUser();

      const response = await usersClient[role].update(user.id, { name });

      const denied = updateStatus === 403;
      const expected = denied ? user : { ...user, name };
      if (denied) {
        await expectError(response, 403);
      } else {
        expect(response.status()).toBe(updateStatus);
        expect(userSchema.parse(await response.json())).toEqual(expected);
      }
      const getResponse = await usersClient.admin.getById(user.id);
      expect(getResponse.status()).toBe(200);
      expect(userSchema.parse(await getResponse.json())).toEqual(expected);
    });

    const deleteStatus = permissions.deleteUser[role];
    test(`${deleteIds[role]} delete as ${role} returns ${deleteStatus}`, async ({
      usersClient,
      createUser,
    }) => {
      const { user } = await createUser();

      const response = await usersClient[role].delete(user.id);

      if (deleteStatus === 403) {
        await expectError(response, 403);
        const getResponse = await usersClient.admin.getById(user.id);
        expect(getResponse.status()).toBe(200);
        expect(userSchema.parse(await getResponse.json())).toEqual(user);
      } else {
        expect(response.status()).toBe(deleteStatus);
        await expectError(await usersClient.admin.getById(user.id), 404);
      }
    });
  }

  test('PERM-09 create without a token returns 401', async ({ usersClient }) => {
    await expectError(await usersClient.anonymous.create(buildUser()), 401);
  });

  test('PERM-10 get without a token returns 401', async ({ usersClient, createUser }) => {
    const { user } = await createUser();

    await expectError(await usersClient.anonymous.getById(user.id), 401);
  });

  test('PERM-11 update without a token returns 401', async ({ usersClient, createUser }) => {
    const { user } = await createUser();
    const { name } = buildUser();

    await expectError(await usersClient.anonymous.update(user.id, { name }), 401);
  });

  test('PERM-12 delete without a token returns 401', async ({ usersClient, createUser }) => {
    const { user } = await createUser();

    await expectError(await usersClient.anonymous.delete(user.id), 401);
  });

  test('PERM-13 invalid token returns 401', async ({ usersClient, createUser }) => {
    const { user } = await createUser();

    const response = await usersClient.admin.getById(user.id, {
      Authorization: 'Bearer invalid-token',
    });

    await expectError(response, 401);
  });

  test('PERM-14 403 is checked before 400', async ({ usersClient }) => {
    await expectError(await usersClient.viewer.create({}), 403);
  });

  test('PERM-15 update: 403 is checked before 404', async ({ usersClient }) => {
    const { name } = buildUser();

    await expectError(await usersClient.viewer.update(randomUUID(), { name }), 403);
  });

  test('PERM-16 delete: 403 is checked before 404', async ({ usersClient }) => {
    await expectError(await usersClient.viewer.delete(randomUUID()), 403);
  });

  test('PERM-17 401 is checked before 404 and 400', async ({ usersClient }) => {
    await expectError(await usersClient.anonymous.update(randomUUID(), {}), 401);
  });
});
