import type { APIResponse } from '@playwright/test';
import type { Headers } from '../headers/headers';
import type { Query } from '../query/query';
import type { CreateUserRequest, UpdateUserRequest } from '../requests/user.request';
import { BaseClient } from './base.client';

// Request bodies are Partial, so negative tests can leave out a field.
export class UsersClient extends BaseClient {
  create(data: Partial<CreateUserRequest>, headers?: Headers, query?: Query): Promise<APIResponse> {
    return this.send('POST', 'users', { data, headers, query });
  }

  getById(id: string, headers?: Headers, query?: Query): Promise<APIResponse> {
    return this.send('GET', `users/${id}`, { headers, query });
  }

  update(
    id: string,
    data: Partial<UpdateUserRequest>,
    headers?: Headers,
    query?: Query,
  ): Promise<APIResponse> {
    return this.send('PATCH', `users/${id}`, { data, headers, query });
  }

  delete(id: string, headers?: Headers, query?: Query): Promise<APIResponse> {
    return this.send('DELETE', `users/${id}`, { headers, query });
  }
}
