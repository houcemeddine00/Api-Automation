import { randomUUID } from 'node:crypto';
import type { CreateUserRequest } from '../requests/user.request';

/** Pass `undefined` for a field to leave it out of the JSON body. */
export function buildUser(overrides: Partial<CreateUserRequest> = {}) {
  const id = randomUUID();
  return {
    email: `user-${id}@example.com`,
    name: `User ${id}`,
    password: `password-${id}`,
    ...overrides,
  };
}
