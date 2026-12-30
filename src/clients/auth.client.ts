import type { APIResponse } from '@playwright/test';
import type { Headers } from '../headers/headers';
import type { LoginRequest } from '../requests/auth.request';
import { BaseClient } from './base.client';

export class AuthClient extends BaseClient {
  // Partial, so negative tests can leave out a field.
  login(data: Partial<LoginRequest>, headers?: Headers): Promise<APIResponse> {
    return this.send('POST', 'auth/login', { data, headers });
  }
}
