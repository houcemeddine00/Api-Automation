# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Playwright + TypeScript API tests (no browsers) that run against an in-memory fake API, `mock-api/server.ts`.

## Commands

The project runs on Bun, not Node/npm. `bunfig.toml` (`run.bun = true`) makes every script, including Playwright, ESLint and `tsc`, use the Bun runtime.

```sh
bun install
cp .env.example .env                              # required: env.ts throws on missing or invalid variables
bun run test                                      # all tests; starts the fake API automatically
bun run test tests/users/crud.spec.ts             # one file
bun run test --grep CRUD-03                       # one test, by its ID
bun run test:smoke                                # @smoke only
bun run mock                                      # fake API alone, on port 3000
bun run typecheck
bun run lint
bun run report                                    # last HTML report
bun run test:hooks                                # tests of the Claude Code hooks, after a change in .claude/hooks
```

- Use `bun run test`, never `bun test`: the latter starts Bun's own test runner instead of Playwright.
- Locally, Playwright reuses a server already listening on port 3000. Restart it after editing `mock-api/server.ts`, or tests run against the old code.
- CI (`.github/workflows/api-tests.yml`) runs typecheck, lint and all tests. The Bun version comes from `packageManager` in `package.json`.

## Architecture

Specs import `test` and `expect` from `src/fixtures/api.fixture.ts`, not from `@playwright/test`. That fixture file ties the layers together:

- **Tokens** are worker-scoped: each worker logs in once per role. `usersClient` is a record (`admin`, `viewer`, `anonymous`), so a test picks its role with `usersClient.viewer.create(...)`.
- **Clients** (`src/clients/`) extend `BaseClient` and return the raw `APIResponse`; they never assert. Request bodies are `Partial` so negative tests can omit fields, and a `headers` argument can override the auth header. `UsersClient` methods take an optional `query` last. Paths have no leading `/`, otherwise they would replace the `/api` part of the base URL.
- **API log**: `BaseClient.send` records every call in `apiLog`. It is attached to the report as `api-calls` when a test fails, with keys named `password` or `token` masked. Playwright traces are off because they would store those secrets unmasked.
- **Cleanup depends on that log**: `usersClient` teardown finds each `POST .../users` response containing an `id` and deletes that user as admin. This also catches users created by a request that should have been rejected. Requests that bypass the clients are neither logged nor cleaned up.

Conventions across the specs:

- Request interfaces live in `src/requests/`, response schemas in `src/responses/`, headers in `src/headers/`, the query parameter type in `src/query/`. Specs reuse them and never define their own.
- Response schemas are `z.strictObject`, so an unexpected extra field (such as a leaked `password`) fails the test. Check errors with `expectError(response, status)` from `tests/support/`.
- Expected status per role and endpoint lives in `src/data/permissions.ts`; specs loop over `roles` and read it from there.
- Tests run fully in parallel against shared state. Create data with `createUser()` or `buildUser()` (unique values); pass `undefined` as an override to leave a field out.
- Titles start with a unique ID (`AUTH-`, `CRUD-`, `PERM-`, `VAL-`). Describes are tagged `@regression`, and critical tests also `@smoke`.
- Tests assert the order of checks: 401, 403, 404, 400, then 409. This is why the fake API receives the body as text and each handler parses it only after the earlier checks.
- ESLint forbids importing `mock-api` from `src` or `tests`, so the suite can also run against a real API.

## Adding a domain or switching to a real API

`README.md` has the step-by-step lists for both. For a real API, set `API_BASE_URL`, the role credentials and `USE_MOCK_API=false`. The tests create and delete users, so use a test environment.
