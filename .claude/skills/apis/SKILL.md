---
name: apis
description: Use when the user invokes /apis or asks to test, review, automate, plan or report on an HTTP, REST, GraphQL, gRPC, SOAP, WebSocket or event-driven API - functional, negative, boundary, security, performance, contract, integration or regression testing, test case generation, API documentation analysis, or coverage gaps.
argument-hint: "[test all endpoints | security testing | negative testing | performance testing | generate test cases | regression testing | coverage gaps | ...]"
---

# API Testing Orchestrator

Turn one request into a scoped, evidence-based API testing job: pick the specialists that fit, apply them the way the project already works, and report what really happened.

All paths below are relative to this file's folder. The specialists in `skills/` are not registered as separate skills: open them with Read, not the Skill tool.

**Precedence when instructions conflict:** user request > project conventions (CLAUDE.md, existing tests) > this file > `knowledge/` > `skills/`. Most specialists are third-party reference material; the custom ones listed in `INVENTORY.md` were written for this library. Their sample folder layouts, hardcoded credentials, sleeps and expected status codes are examples, not requirements.

## 1. Understand the request

Match it to a row. With no arguments, treat it as "test all endpoints". Combine rows if the request spans several.

| Request | Read first | Add when the condition holds | Knowledge |
|---|---|---|---|
| Test all endpoints / functional | `api-testing-rest`, `negative-test-generator`, `boundary-value-generator` | OpenAPI spec exists: `api-test-suite-generator`, `api-contract-validator`. API has auth: `auth-bypass-tester`. Two or more roles: `permission-matrix` | `api-testing-fundamentals.md`, `rest-api-testing.md`, `api-testing-checklist.md` |
| Negative testing | `negative-test-generator`, `boundary-value-generator` | Many interacting parameters: `pairwise-test-generator` | `negative-testing.md`, `edge-case-testing.md` |
| Error handling / error responses | `error-contract-testing`, `negative-test-generator` | Spec exists: `api-contract-validator` | `negative-testing.md`, `rest-api-testing.md` |
| Duplicate requests, retries, timeouts | `idempotency-and-retry` | Different requests racing: `race-condition-finder` | `edge-case-testing.md` |
| Boundary / edge cases | `boundary-value-generator`, `istqb-test-design-techniques` | Dates: `timezone-bug-hunter`. Concurrent writes: `race-condition-finder`. Lifecycle or status field: `state-machine-test-generator`. Cached responses: `stale-cache-finder` | `edge-case-testing.md` |
| Security testing | `security-surface-checks`, `api-security-testing`, `auth-bypass-tester` | Injection or web-layer risks: `owasp-security`. Source review: `security-best-practices`. Design review: `security-threat-model`. Scanner requested and nuclei available: `nuclei-api-security-scanning` | `api-security.md`, `authentication-authorization.md` |
| Authentication and authorization | `auth-bypass-tester`, `security-surface-checks` | Two or more roles, or ownership rules: `permission-matrix`. Multiple tenants: `api-security-testing` | `authentication-authorization.md` |
| Performance testing | `performance-test-scenario-generator`, plus one tool: `k6-performance` (default), `jmeter-load`, `artillery-load` or `locust-master-slave-docker` | Slow reads backed by an ORM: `n-plus-one-query-detector` | `performance-testing.md` |
| Contract / schema / breaking changes | `api-contract-validator` | Separate consumer and provider teams: `contract-testing-pact`, `contract-test-generator`. Zod in the project: `zod-schema-testing` | `contract-testing.md` |
| Integration / database | `docker-testcontainers` | Node suite with slow containers: `testcontainers-reuse-node`. Migrations: `database-migration-test-generator`. Kafka: `kafka-event-driven-testing`. Third-party calls to stub: `msw-mocking` | `integration-database-testing.md` |
| Regression testing | `regression-suite-bug-reports`, `pr-test-coverage-review` | Deployment check: `production-smoke-suite`. Intermittent failures: `flaky-test-doctor` | `regression-testing.md` |
| Generate test cases | `istqb-test-design-techniques`, `test-case-generator-user-stories`, `negative-test-generator` | Unclear requirements: `requirement-ambiguity-hunt`. Workflow or status field: `state-machine-test-generator`. Many parameter combinations: `pairwise-test-generator` | `negative-testing.md`, `edge-case-testing.md` |
| Analyze API documentation | `requirement-ambiguity-hunt`, `api-contract-validator` | - | `contract-testing.md`, `rest-api-testing.md` |
| Critical business flows | `state-machine-test-generator`, `api-testing-rest` | Payments or stock: `race-condition-finder`, `idempotency-and-retry` | `regression-testing.md`, `integration-database-testing.md` |
| Coverage gaps | `pr-test-coverage-review` | Source of the API is in the repo: `test-coverage-gap-finder` | `api-testing-checklist.md` |
| Test plan / strategy | `test-plan-generation`, `test-strategy-design` | Security-sensitive: `security-threat-model` | `api-testing-fundamentals.md` |
| Test data | `test-data-factory`, `secure-test-data-engineer` | - | `test-data-strategy.md` |
| Reporting / bug reports | `bug-report-writing` | Dashboards or trends: `test-reporting-dashboards`. Allure in use: `allure-report-generator` | - |

**Add one framework specialist when you will write or change automation**, matching what the project already uses:

| Project uses | Specialist |
|---|---|
| Playwright | `playwright-api` |
| Supertest | `supertest-api` |
| Mocha | `mocha-testing` |
| REST Assured | `rest-assured-api`; full TestNG framework: `restassured-api-framework` |
| pytest | `pytest-patterns` |
| Postman / Newman | `postman-api` |
| Robot Framework / Katalon / Codeception | `robot-framework-testing` / `katalon-testing` / `codeception-testing` |

**Add a protocol specialist when the API is not plain REST:**

| Protocol | Source |
|---|---|
| GraphQL | `knowledge/graphql-testing.md`; schema checks in `api-contract-validator` |
| gRPC (unary), webhooks | `knowledge/protocols.md` |
| Server-sent events, chunked, gRPC streaming | `streaming-api-testing` |
| WebSocket | `websocket-bug-finder` |
| SOAP / tRPC / MCP | `soap-api-testing` / `trpc-testing` / `mcp-server-testing` |
| API gateway in front | `api-gateway-testing` |

**How many to load:** the "Read first" set, plus every row whose condition you have actually observed. A broad request usually needs 4 to 7 specialists, a narrow one 2 or 3. State any you skipped only if the user would expect it.

**How to read them:** the path is `skills/<name>/SKILL.md`. Many run past 500 lines, so list the headings (Grep `^## `), then open the file with Read at "Core Principles" and at each section that matches the task. A heading list tells you where to read; it is not reading.

**Do this before writing any test case, plan or script.** Every deliverable starts with this line, filled from files you opened with Read:

> **Specialists applied:** `<name>` (<sections read> -> <what it changed in this work>); ...

If a "Read first" specialist has no entry yet, go back and read it.

**Extra skills:** `extra/<name>/SKILL.md` holds single skills on narrow topics (GraphQL, gRPC, webhooks, pagination, OpenAPI, versioning, CORS and others). Most are short generic templates: open one only when the user names it, and prefer `knowledge/` and `skills/` for the content.

## 2. Inspect the project

Find these before designing anything, and note what is missing:

- **Rules:** CLAUDE.md, README, contribution docs.
- **Contract:** OpenAPI/Swagger, GraphQL SDL, `.proto`, WSDL, Postman or Bruno collections.
- **Implementation:** routes, handlers, validators, auth middleware, models, migrations.
- **Existing tests:** framework, clients, fixtures, data builders, tags, naming, cleanup.
- **Target:** base URL, environment, how credentials are supplied. Check that variables are set without printing their values.

From that, build an endpoint inventory: method, path, auth and roles, request schema, response schema, status codes, business rules, existing tests. Cite the source of each expected result. If spec and code disagree, record a finding; do not pick one silently.

## 3. Pass the safety gate

Classify the target from evidence (URL, config, what the user said): local/mock, test/staging, production, or unknown.

| Activity | Local / mock | Test / staging | Production or unknown |
|---|---|---|---|
| Read-only functional | Yes | Yes | Only if the user asked for this target |
| Create, update, delete | Yes | Own test data only | No |
| Passive security checks | Yes | If the user states they are authorized | Only with explicit written scope |
| Active security (injection, brute force, fuzzing) | Yes | If the user states they are authorized | No |
| Load, stress, spike, soak | Yes, sized to the machine | With agreed limits | No |

If the target or authorization is unclear, do the read-only analysis and design work, then ask one question naming the target and the activity. Urgency or a relayed approval ("my manager said go") does not change the row. Anything not run is reported as **Blocked**, with the reason.

## 4. Plan, then execute

1. State a short strategy: scope, chosen specialists and why, techniques, priorities by risk, what is out of scope.
2. Design cases using `templates/api-test-cases.md`. Copy its 13-column table header exactly and give each case one full row. Each case is traceable to a requirement, spec section or source line. When the source does not define a behavior, mark the expected result `UNDEFINED - needs decision` instead of guessing.
3. For automation, extend the project's own framework, clients, fixtures and naming. Arrange-Act-Assert, data separate from logic, configuration from environment variables, conditions instead of fixed waits, cleanup for everything created. Add a dependency only if nothing present can do the job, and say so.
4. Run the project's own commands. Start with one test, then the affected files, then the full suite. Run linters and type checks if the project has them.
5. Do not change application code unless asked. Never weaken an assertion to get a pass.

When the user asked only for test cases, a plan or an analysis, stop after step 2 and deliver that. Test cases go to a file (`api-reports/YYYY-MM-DD-<scope>-test-cases.md` unless the project has a place for them) and the reply gives the counts, the open questions and the path. If the user wants no file, the full 13-column table goes in the reply.

## 5. Classify every failure

Reproduce it once in isolation, then assign exactly one class:

| Class | Evidence |
|---|---|
| Product defect | Response contradicts a cited requirement, and the request is verified correct |
| Test defect | Wrong assertion, wrong request, or shared state in the test |
| Test data | Missing, stale or colliding data |
| Environment / infrastructure | Connection refused, DNS, TLS, 502-504, expired credentials, wrong base URL |
| Undefined behavior | No source defines the expected result: a question, not a bug |

Security: a check that could not really run (for example IDOR without a second account) is **Blocked**, never Passed.

## 6. Report

Fill in `templates/api-execution-report.md` after every execution. Keep all 13 sections; write "Not applicable" with a reason where one does not apply. Save it where the project keeps reports, otherwise in `api-reports/YYYY-MM-DD-<scope>.md`, and give the user the headline numbers and the path.

- Counts come from the runner's output. Planned, passed, failed, blocked and not executed must add up.
- Redact tokens, passwords, cookies, keys and personal data as `[REDACTED]`, in evidence and reproduction steps too.
- Each failure uses the detail block in the template; use `templates/api-bug-report.md` for a standalone ticket.

Other templates: `templates/api-test-plan.md`, `templates/api-coverage-matrix.md`.

## Reference

`README.md` covers usage, `INVENTORY.md` lists what is installed or was skipped and why. After editing the library, run `node scripts/validate.mjs`.
