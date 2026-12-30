import type { APIRequestContext, APIResponse } from '@playwright/test';
import { buildHeaders, type Headers } from '../headers/headers';
import type { Query } from '../query/query';

export interface ApiCall {
  method: string;
  /** Without the query string, which is logged in `query` so that secrets in it are masked. */
  url: string;
  query?: Query;
  status: number;
  requestBody?: object;
  responseBody: unknown;
}

export abstract class BaseClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly log: ApiCall[],
    private readonly token?: string,
  ) {}

  protected async send(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    options: { data?: object; headers?: Headers; query?: Query } = {},
  ): Promise<APIResponse> {
    const response = await this.request.fetch(path, {
      method,
      data: options.data,
      params: options.query,
      headers: buildHeaders(this.token, options.headers),
    });
    this.log.push({
      method,
      url: response.url().split('?')[0],
      query: options.query,
      status: response.status(),
      requestBody: options.data,
      responseBody: parseBody(await response.text()),
    });
    return response;
  }
}

function parseBody(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
