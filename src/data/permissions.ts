import type { Role } from '../config/env';

type Endpoint = 'login' | 'createUser' | 'getUser' | 'updateUser' | 'deleteUser';

/** Expected status per role for a valid request. */
export const permissions: Record<Endpoint, Record<Role, number>> = {
  login: { admin: 200, viewer: 200 },
  createUser: { admin: 201, viewer: 403 },
  getUser: { admin: 200, viewer: 200 },
  updateUser: { admin: 200, viewer: 403 },
  deleteUser: { admin: 204, viewer: 403 },
};
