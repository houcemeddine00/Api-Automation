# Project context

Written by the SessionStart hook. Do not edit: changes are overwritten.

- Package manager: bun@1.4.5
- Installed: Playwright 1.66.1, TypeScript 6.0.3 (strict, noUnusedLocals, noUnusedParameters), ESLint 10.17.0, formatter none
- Scripts: mock, test, test:smoke, typecheck, lint, report, test:hooks
- Specs:
  - tests/auth/login.spec.ts: AUTH-01 to AUTH-07 (7)
  - tests/users/crud.spec.ts: CRUD-01 to CRUD-08 (8)
  - tests/users/permissions.spec.ts: PERM-01 to PERM-17 (17)
  - tests/users/validation.spec.ts: VAL-01 to VAL-11 (11)
- Endpoints with a client:
  - POST /auth/login: login() in src/clients/auth.client.ts
  - POST /users: create() in src/clients/users.client.ts
  - GET /users/{id}: getById() in src/clients/users.client.ts
  - PATCH /users/{id}: update() in src/clients/users.client.ts
  - DELETE /users/{id}: delete() in src/clients/users.client.ts
- Fixtures: src/fixtures/api.fixture.ts
- Requirements and API specifications: none in the project. Ask for them before claiming BRD coverage.
- Agents: api-testcase-reviewer
