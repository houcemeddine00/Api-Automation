# API tests

API tests with Playwright and TypeScript. They run against a small fake API (`mock-api/server.ts`)
that keeps its data in memory.

## Setup

Requires [Bun](https://bun.sh) 1.4.5 or later. No browsers are needed.

```sh
bun install
cp .env.example .env
```

## Run

| Command | What it does |
|---|---|
| `bun run test` | Runs all tests. Starts the fake API automatically. |
| `bun run test:smoke` | Runs the `@smoke` tests only. |
| `bun run mock` | Runs the fake API alone, on port 3000. |
| `bun run typecheck` | Checks types. |
| `bun run lint` | Runs ESLint. |
| `bun run report` | Opens the last HTML report. |
| `bun run test:hooks` | Tests the Claude Code hooks. See `.claude/README.md`. |

Use `bun run test`, not `bun test`: the second one starts Bun's own test runner instead of Playwright.

Locally, the tests reuse a fake API that is already running on port 3000. Restart it after you
change `mock-api/server.ts`.

When a test fails, the report has an `api-calls` attachment with the method, URL, query, status and bodies
of each call. Tokens and passwords are masked.

## Claude Code skills

The project skills are in `.claude/skills/`.

| Skill | What it does |
|---|---|
| `/apis` | Picks the right API testing specialists for a task, such as functional, security or performance testing, and applies them to the project. It checks that the target is safe to test, runs the work and reports the results. |
| `/create-test-cases` | Writes test cases from a BRD, a user story or a single feature or endpoint, each traced to a quote from the source. Where the source is silent or contradicts itself, it records a question instead of guessing the expected result. |
| `/enhance-test-cases` | Improves existing API test cases or writes new ones from requirements, API contracts, workflows or QA workbooks. It keeps the workbook's format and traceability, in simple language that a business analyst can read. |
| `/api-testcase-review` | Reviews existing API test cases against the BRD and the API specification, using the `api-testcase-reviewer` agent. It reports coverage gaps, wrong expected results, duplicates and missing scenarios, without changing the source documents. |
| `/api-flow` | Creates, enhances and reviews API test cases in one run, with a new agent for each stage. It needs a BRD and an API specification before it starts. |

## Add a domain

For example, `orders`:

1. `src/requests/order.request.ts`: request interfaces. `src/responses/order.response.ts`: Zod response schemas.
2. `src/data/order.factory.ts`: a factory with unique data and overrides.
3. `src/clients/orders.client.ts`: a class that extends `BaseClient`. Paths have no leading `/`.
4. `src/data/permissions.ts`: the expected status per role for each endpoint.
5. `src/fixtures/api.fixture.ts`: a fixture that provides the client and deletes what the test created.
6. `tests/orders/`: the specs. Tag them `@regression`, and also `@smoke` for the critical ones.
7. `mock-api/server.ts`: the endpoints, if you still use the fake API.

## Switch to a real API

1. In `.env`, set `API_BASE_URL` and the credentials of one existing user per role.
2. Set `USE_MOCK_API=false`, so the fake API is not started.
3. In the pipeline, replace the `cp .env.example .env` step with variables from repository secrets.

The tests create and delete users, so use a test environment.
