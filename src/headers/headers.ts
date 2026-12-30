export type Headers = Record<string, string>;

export function buildHeaders(token?: string, overrides: Headers = {}): Headers {
  return {
    Accept: 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...overrides,
  };
}
