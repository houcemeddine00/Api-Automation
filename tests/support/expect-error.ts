import type { APIResponse } from '@playwright/test';
import { expect } from '../../src/fixtures/api.fixture';
import { errorSchema } from '../../src/responses/error.response';

export async function expectError(response: APIResponse, status: number): Promise<void> {
  expect(response.status()).toBe(status);
  expect(errorSchema.parse(await response.json()).statusCode).toBe(status);
}
