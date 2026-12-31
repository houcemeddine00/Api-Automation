# Installation inventory

Catalogue: https://qaskills.sh/skills, 491 skills listed in its sitemap on 2026-12-30. Every one is accounted for below.
Installer: `@qaskills/cli` 0.4.1. Source repository: https://github.com/PramodDutta/qaskills, commit `880116f8d846643248643dd2828b4bc26ceaeb7b`.

| Result | Count |
|---|---|
| Installed | 62 |
| Relevant topic, skipped: empty template | 86 |
| Reviewed, skipped: other reasons | 38 |
| Installation failures | 0 |
| Not API testing | 305 |
| **Total** | **491** |

## How skills were installed

`npx @qaskills/cli@0.4.1 add <skill> --agent claude-code --dir <staging> --yes`, with telemetry off (`QASKILLS_TELEMETRY=0`). Files were checked in staging, then copied here unmodified. Without `--dir` the CLI writes to `~/.claude/commands`, not to this library.

**Checks on each installed skill:** delivered skill matches the requested one; text identical to the source repository (apart from metadata) where it is published there; pattern scan for prompt injection, hidden characters, remote code execution, credential access and destructive commands; content is not the empty template. The scan found only SQL-injection test strings, `rm -rf allure-results` and `DROP DATABASE` for disposable test databases. No script was run. The scan is pattern based; the community skills were also read, the long first-party ones were not read line by line.

## Installed

"Score" is the site's own quality score.

### Functional and test design

| Skill | Purpose | Author | Version | Score | Source |
|---|---|---|---|---|---|
| [api-testing-rest](skills/api-testing-rest/SKILL.md) | Comprehensive RESTful API testing patterns covering HTTP methods, status codes, request/response validation, authentication, error handling, and contract testing. | thetestingacademy | 1.0.0 | 82 | [page](https://qaskills.sh/skills/thetestingacademy/api-testing-rest) |
| [api-test-suite-generator](skills/api-test-suite-generator/SKILL.md) | Automatically generate comprehensive API test suites from OpenAPI specifications covering CRUD operations, error handling, authentication, pagination, and edge cases | Pramod | 1.0.0 | 89 | [page](https://qaskills.sh/skills/Pramod/api-test-suite-generator) |
| [negative-test-generator](skills/negative-test-generator/SKILL.md) | Systematically generate negative test cases covering invalid inputs, unauthorized actions, missing required fields, exceeded limits, and malformed request payloads | Pramod | 1.0.0 | 87 | [page](https://qaskills.sh/skills/Pramod/negative-test-generator) |
| [boundary-value-generator](skills/boundary-value-generator/SKILL.md) | Generate boundary value test cases for numeric ranges, string lengths, date ranges, collection sizes, and domain-specific constraints using systematic analysis techniques | Pramod | 1.0.0 | 86 | [page](https://qaskills.sh/skills/Pramod/boundary-value-generator) |
| [pairwise-test-generator](skills/pairwise-test-generator/SKILL.md) | Generate optimized test combinations using pairwise (all-pairs) testing algorithms to achieve maximum coverage with minimum test cases across multiple input parameters | Pramod | 1.0.0 | 85 | [page](https://qaskills.sh/skills/Pramod/pairwise-test-generator) |
| [state-machine-test-generator](skills/state-machine-test-generator/SKILL.md) | Generate comprehensive test cases from state machine models covering all states, transitions, guard conditions, and invalid transition attempts for workflow-heavy... | Pramod | 1.0.0 | 86 | [page](https://qaskills.sh/skills/Pramod/state-machine-test-generator) |
| [istqb-test-design-techniques](skills/istqb-test-design-techniques/SKILL.md) | Apply classic test design techniques the ISTQB way, equivalence partitioning, boundary value analysis, decision tables, state transition testing, and pairwise... | thetestingacademy | 1.0.0 | 82 | [page](https://qaskills.sh/skills/thetestingacademy/istqb-test-design-techniques) |
| [race-condition-finder](skills/race-condition-finder/SKILL.md) | Detect and reproduce race conditions in web applications including double submissions, concurrent state mutations, and timing-dependent UI bugs | Pramod | 1.0.0 | 88 | [page](https://qaskills.sh/skills/Pramod/race-condition-finder) |
| [timezone-bug-hunter](skills/timezone-bug-hunter/SKILL.md) | Detect timezone-related bugs including incorrect date conversions, DST edge cases, locale formatting issues, and UTC offset miscalculations across application layers | Pramod | 1.0.0 | 87 | [page](https://qaskills.sh/skills/Pramod/timezone-bug-hunter) |
| [stale-cache-finder](skills/stale-cache-finder/SKILL.md) | Identify stale cache issues across browser cache, CDN layers, API response caching, and application-level caches that cause users to see outdated content | Pramod | 1.0.0 | 85 | [page](https://qaskills.sh/skills/Pramod/stale-cache-finder) |
| [requirement-ambiguity-hunt](skills/requirement-ambiguity-hunt/SKILL.md) | Find what a user story does not say before writing a single test - undefined terms, unstated clocks, cross-rule contradictions, missing error paths - and turn each... | opaland | 1.0.0 | 85 | [page](https://qaskills.sh/skills/opaland/requirement-ambiguity-hunt) |
| [test-case-generator-user-stories](skills/test-case-generator-user-stories/SKILL.md) | Automatically generate comprehensive test cases from user stories and acceptance criteria using BDD patterns, equivalence partitioning, and risk-based prioritization | Pramod | 1.0.0 | 87 | [page](https://qaskills.sh/skills/Pramod/test-case-generator-user-stories) |

### Security

| Skill | Purpose | Author | Version | Score | Source |
|---|---|---|---|---|---|
| [api-security-testing](skills/api-security-testing/SKILL.md) | Comprehensive API security testing based on OWASP API Security Top 10 including broken authentication, injection attacks, rate limiting, BOLA/BFLA vulnerabilities,... | thetestingacademy | 1.0.0 | 81 | [page](https://qaskills.sh/skills/thetestingacademy/api-security-testing) |
| [auth-bypass-tester](skills/auth-bypass-tester/SKILL.md) | Comprehensive authentication and authorization bypass testing including session hijacking, privilege escalation, JWT manipulation, and access control verification | Pramod | 1.0.0 | 91 | [page](https://qaskills.sh/skills/Pramod/auth-bypass-tester) |
| [owasp-security](skills/owasp-security/SKILL.md) | OWASP Top 10 security testing patterns and vulnerability scanning | thetestingacademy | 1.0.0 | 89 | [page](https://qaskills.sh/skills/thetestingacademy/owasp-security) |
| [nuclei-api-security-scanning](skills/nuclei-api-security-scanning/SKILL.md) | Teach agents to run Nuclei DAST and API security scans in CI, write templates, and gate builds on actionable findings. | thetestingacademy | 1.0.0 | 83 | [page](https://qaskills.sh/skills/thetestingacademy/nuclei-api-security-scanning) |
| [security-threat-model](skills/security-threat-model/SKILL.md) | Repository-grounded threat modeling that enumerates trust boundaries, assets, attacker capabilities, abuse paths, and mitigations to produce actionable AppSec-grade... | openai | 1.0.0 | 82 | [page](https://qaskills.sh/skills/openai/security-threat-model) |
| [security-best-practices](skills/security-best-practices/SKILL.md) | Perform language and framework specific security best-practice reviews, vulnerability detection, and secure-by-default coding guidance for Python,... | openai | 1.0.0 | 86 | [page](https://qaskills.sh/skills/openai/security-best-practices) |
| [security-surface-checks](skills/security-surface-checks/SKILL.md) | Run the six passive security checks a QA engineer can own - auth boundaries, IDOR, error handling, user enumeration, headers, ZAP baseline - each as a protocol with... **Note:** Folder name shortened | opaland | 1.0.0 | 100 | [page](https://qaskills.sh/skills/opaland/security-surface-checks-passive-risk-ranked-with-the-mis-runs-named) |

### Contract and schema

| Skill | Purpose | Author | Version | Score | Source |
|---|---|---|---|---|---|
| [api-contract-validator](skills/api-contract-validator/SKILL.md) | Validate API responses against OpenAPI/Swagger specifications, JSON Schema definitions, and consumer-driven contracts to prevent breaking changes | Pramod | 1.0.0 | 88 | [page](https://qaskills.sh/skills/Pramod/api-contract-validator) |
| [contract-test-generator](skills/contract-test-generator/SKILL.md) | Generate consumer-driven contract tests using Pact framework to verify API provider-consumer compatibility and prevent integration breaking changes | Pramod | 1.0.0 | 88 | [page](https://qaskills.sh/skills/Pramod/contract-test-generator) |
| [contract-testing-pact](skills/contract-testing-pact/SKILL.md) | Consumer-driven contract testing with Pact and Pact Broker | thetestingacademy | 1.0.0 | 84 | [page](https://qaskills.sh/skills/thetestingacademy/contract-testing-pact) |
| [zod-schema-testing](skills/zod-schema-testing/SKILL.md) | Comprehensive testing patterns for Zod schemas covering validation testing, transform testing, error message verification, and integration with API endpoints and forms | thetestingacademy | 1.0.0 | 80 | [page](https://qaskills.sh/skills/thetestingacademy/zod-schema-testing) |

### Performance

| Skill | Purpose | Author | Version | Score | Source |
|---|---|---|---|---|---|
| [k6-performance](skills/k6-performance/SKILL.md) | Modern load testing with k6 including thresholds, scenarios, and custom metrics | thetestingacademy | 1.0.0 | 87 | [page](https://qaskills.sh/skills/thetestingacademy/k6-performance) |
| [performance-test-scenario-generator](skills/performance-test-scenario-generator/SKILL.md) | Generate realistic performance test scenarios with load profiles, ramp-up patterns, think times, and acceptance criteria derived from production traffic analysis | Pramod | 1.0.0 | 87 | [page](https://qaskills.sh/skills/Pramod/performance-test-scenario-generator) |
| [jmeter-load](skills/jmeter-load/SKILL.md) | Apache JMeter load testing with thread groups, assertions, and distributed testing | thetestingacademy | 1.0.0 | 82 | [page](https://qaskills.sh/skills/thetestingacademy/jmeter-load) |
| [artillery-load](skills/artillery-load/SKILL.md) | Modern load testing toolkit with YAML-based scenarios, metrics, and CI/CD integration | thetestingacademy | 1.0.0 | 83 | [page](https://qaskills.sh/skills/thetestingacademy/artillery-load) |
| [locust-master-slave-docker](skills/locust-master-slave-docker/SKILL.md) | Setup and configure Locust master-slave distributed load testing with Docker. Use when: scaling load tests across multiple workers, distributing load across... **Note:** Metadata name is `setup-locust-master-slave` | bavithiranhardy14 | 1.0.0 | 75 | [page](https://qaskills.sh/skills/bavithiranhardy14/locust-master-slave-docker) |
| [n-plus-one-query-detector](skills/n-plus-one-query-detector/SKILL.md) | Detect and eliminate N+1 query problems in database-backed applications through query counting, execution plan analysis, and ORM configuration auditing | Pramod | 1.0.0 | 89 | [page](https://qaskills.sh/skills/Pramod/n-plus-one-query-detector) |

### Frameworks

| Skill | Purpose | Author | Version | Score | Source |
|---|---|---|---|---|---|
| [playwright-api](skills/playwright-api/SKILL.md) | API testing with Playwright APIRequestContext for REST and GraphQL endpoints | thetestingacademy | 1.0.0 | 88 | [page](https://qaskills.sh/skills/thetestingacademy/playwright-api) |
| [supertest-api](skills/supertest-api/SKILL.md) | HTTP assertion library for Node.js API testing with Express, Koa, and Fastify | thetestingacademy | 1.0.0 | 86 | [page](https://qaskills.sh/skills/thetestingacademy/supertest-api) |
| [mocha-testing](skills/mocha-testing/SKILL.md) | Flexible JavaScript testing framework with async support, hooks, and rich reporter ecosystem | thetestingacademy | 1.0.0 | 81 | [page](https://qaskills.sh/skills/thetestingacademy/mocha-testing) |
| [rest-assured-api](skills/rest-assured-api/SKILL.md) | Java REST API testing with REST Assured including JSON schema validation | thetestingacademy | 1.0.0 | 85 | [page](https://qaskills.sh/skills/thetestingacademy/rest-assured-api) |
| [restassured-api-framework](skills/restassured-api-framework/SKILL.md) | Production-grade REST API automation framework with REST Assured, POJO serialization using GSON, PayloadManager pattern, E2E integration workflows with TestNG... | thetestingacademy | 1.0.0 | 89 | [page](https://qaskills.sh/skills/thetestingacademy/restassured-api-framework) |
| [postman-api](skills/postman-api/SKILL.md) | Postman collections, environments, pre-request scripts, and Newman CI | thetestingacademy | 1.0.0 | 84 | [page](https://qaskills.sh/skills/thetestingacademy/postman-api) |
| [pytest-patterns](skills/pytest-patterns/SKILL.md) | Python testing with pytest fixtures, parametrize, markers, and plugins | thetestingacademy | 1.0.0 | 88 | [page](https://qaskills.sh/skills/thetestingacademy/pytest-patterns) |
| [robot-framework-testing](skills/robot-framework-testing/SKILL.md) | Expert-level Robot Framework testing skill covering keyword-driven syntax, SeleniumLibrary, RequestsLibrary, custom Python keywords, data-driven testing, resource... | thetestingacademy | 1.0.0 | 83 | [page](https://qaskills.sh/skills/thetestingacademy/robot-framework-testing) |
| [katalon-testing](skills/katalon-testing/SKILL.md) | Comprehensive testing patterns for Katalon Studio including codeless record-and-playback, Groovy scripted testing, custom keywords, data-driven testing, cross-browser... | thetestingacademy | 1.0.0 | 88 | [page](https://qaskills.sh/skills/thetestingacademy/katalon-testing) |
| [codeception-testing](skills/codeception-testing/SKILL.md) | Expert-level Codeception testing skill for PHP applications. Covers acceptance, functional, and unit testing with the Actor pattern, BDD-style syntax, Page Objects,... | thetestingacademy | 1.0.0 | 85 | [page](https://qaskills.sh/skills/thetestingacademy/codeception-testing) |

### Protocols and infrastructure

| Skill | Purpose | Author | Version | Score | Source |
|---|---|---|---|---|---|
| [trpc-testing](skills/trpc-testing/SKILL.md) | End-to-end type-safe API testing with tRPC covering router testing, middleware testing, subscription testing, and client-server integration testing patterns | thetestingacademy | 1.0.0 | 89 | [page](https://qaskills.sh/skills/thetestingacademy/trpc-testing) |
| [soap-api-testing](skills/soap-api-testing/SKILL.md) | SOAP web service testing including WSDL validation, XML schema testing, WS-Security, and SOAP fault handling verification. | qaskills | 1.0.0 | 88 | [page](https://qaskills.sh/skills/qaskills/soap-api-testing) |
| [streaming-api-testing](skills/streaming-api-testing/SKILL.md) | Streaming API testing skill covering Server-Sent Events testing, chunked transfer encoding, gRPC streaming, real-time data validation, backpressure testing,... | thetestingacademy | 1.0.0 | 80 | [page](https://qaskills.sh/skills/thetestingacademy/streaming-api-testing) |
| [websocket-bug-finder](skills/websocket-bug-finder/SKILL.md) | Test WebSocket connections for reliability including reconnection logic, message ordering, heartbeat mechanisms, and connection state management under adverse conditions | Pramod | 1.0.0 | 87 | [page](https://qaskills.sh/skills/Pramod/websocket-bug-finder) |
| [kafka-event-driven-testing](skills/kafka-event-driven-testing/SKILL.md) | Test Kafka-based event-driven systems, producer and consumer integration tests with Testcontainers, schema compatibility gates, idempotency and ordering verification,... | thetestingacademy | 1.0.0 | 82 | [page](https://qaskills.sh/skills/thetestingacademy/kafka-event-driven-testing) |
| [mcp-server-testing](skills/mcp-server-testing/SKILL.md) | Comprehensive testing patterns for Model Context Protocol servers including tool validation, transport testing, schema verification, and end-to-end MCP integration... | thetestingacademy | 1.0.0 | 88 | [page](https://qaskills.sh/skills/thetestingacademy/mcp-server-testing) |
| [api-gateway-testing](skills/api-gateway-testing/SKILL.md) | API gateway testing skill covering rate limiting validation, request routing, authentication proxy testing, load balancing verification, circuit breaker testing, and... | thetestingacademy | 1.0.0 | 82 | [page](https://qaskills.sh/skills/thetestingacademy/api-gateway-testing) |
| [msw-mocking](skills/msw-mocking/SKILL.md) | Mock Service Worker for seamless API mocking in browser and Node.js environments | thetestingacademy | 1.0.0 | 88 | [page](https://qaskills.sh/skills/thetestingacademy/msw-mocking) |

### Integration, database and data

| Skill | Purpose | Author | Version | Score | Source |
|---|---|---|---|---|---|
| [docker-testcontainers](skills/docker-testcontainers/SKILL.md) | Integration testing with throwaway Docker containers for databases and external services | thetestingacademy | 1.0.0 | 87 | [page](https://qaskills.sh/skills/thetestingacademy/docker-testcontainers) |
| [testcontainers-reuse-node](skills/testcontainers-reuse-node/SKILL.md) | Teaches the agent to speed up Node integration tests with Testcontainers reuse — withReuse(true), TESTCONTAINERS_REUSE_ENABLE, the .testcontainers.properties opt-in,... | thetestingacademy | 1.0.0 | 84 | [page](https://qaskills.sh/skills/thetestingacademy/testcontainers-reuse-node) |
| [database-migration-test-generator](skills/database-migration-test-generator/SKILL.md) | Generate tests for database migration safety covering schema changes, data integrity preservation, rollback verification, and zero-downtime migration validation | Pramod | 1.0.0 | 87 | [page](https://qaskills.sh/skills/Pramod/database-migration-test-generator) |
| [test-data-factory](skills/test-data-factory/SKILL.md) | Build reusable test data factories with builder patterns, realistic fake data generation, relationship handling, and database seeding for consistent test environments | Pramod | 1.0.0 | 87 | [page](https://qaskills.sh/skills/Pramod/test-data-factory) |
| [secure-test-data-engineer](skills/secure-test-data-engineer/SKILL.md) | Generate test data from the schemas you already have. Read OpenAPI, JSON Schema, SQL DDL, or TypeScript models and produce deterministic factories, boundary and... **Note:** The CLI omits its `references/` file; added from the source repository | thetestingacademy | 1.0.0 | 86 | [page](https://qaskills.sh/skills/thetestingacademy/secure-test-data-engineer) |

### Regression

| Skill | Purpose | Author | Version | Score | Source |
|---|---|---|---|---|---|
| [regression-suite-bug-reports](skills/regression-suite-bug-reports/SKILL.md) | Automatically generate regression test cases from bug reports and incident post-mortems to prevent previously fixed defects from recurring | Pramod | 1.0.0 | 85 | [page](https://qaskills.sh/skills/Pramod/regression-suite-bug-reports) |
| [test-coverage-gap-finder](skills/test-coverage-gap-finder/SKILL.md) | Identify untested code paths, uncovered branches, and missing test scenarios using coverage analysis, risk mapping, and change-based coverage tracking | Pramod | 1.0.0 | 87 | [page](https://qaskills.sh/skills/Pramod/test-coverage-gap-finder) |
| [pr-test-coverage-review](skills/pr-test-coverage-review/SKILL.md) | Review pull requests for test coverage like a senior SDET, map the diff to required test classes, spot untested branches and missing regression tests, judge test... | thetestingacademy | 1.0.0 | 81 | [page](https://qaskills.sh/skills/thetestingacademy/pr-test-coverage-review) |
| [production-smoke-suite](skills/production-smoke-suite/SKILL.md) | Design and maintain lightweight production smoke test suites that verify critical user journeys, API health, and infrastructure availability after deployments | Pramod | 1.0.0 | 89 | [page](https://qaskills.sh/skills/Pramod/production-smoke-suite) |
| [flaky-test-doctor](skills/flaky-test-doctor/SKILL.md) | Diagnose flaky test failures from Playwright reports, traces, and rerun history. Classify each failure as product, test, environment, data, or unknown with cited... **Note:** The CLI omits its `references/` file; added from the source repository | thetestingacademy | 1.0.0 | 87 | [page](https://qaskills.sh/skills/thetestingacademy/flaky-test-doctor) |

### Planning and reporting

| Skill | Purpose | Author | Version | Score | Source |
|---|---|---|---|---|---|
| [test-strategy-design](skills/test-strategy-design/SKILL.md) | Comprehensive test strategy design methodology covering risk-based testing, test pyramid optimization, coverage planning, environment strategy, data management, and... | thetestingacademy | 1.0.0 | 80 | [page](https://qaskills.sh/skills/thetestingacademy/test-strategy-design) |
| [test-plan-generation](skills/test-plan-generation/SKILL.md) | Generate comprehensive test plans with coverage matrices and risk-based testing | thetestingacademy | 1.0.0 | 80 | [page](https://qaskills.sh/skills/thetestingacademy/test-plan-generation) |
| [test-reporting-dashboards](skills/test-reporting-dashboards/SKILL.md) | Building test reporting dashboards with real-time execution metrics, trend analysis, flaky test detection, coverage visualization, and integration with Allure,... | thetestingacademy | 1.0.0 | 86 | [page](https://qaskills.sh/skills/thetestingacademy/test-reporting-dashboards) |
| [allure-report-generator](skills/allure-report-generator/SKILL.md) | Configure and generate rich Allure test reports with test categorization, historical trends, environment details, and CI/CD integration for comprehensive test visibility | Pramod | 1.0.0 | 86 | [page](https://qaskills.sh/skills/Pramod/allure-report-generator) |
| [bug-report-writing](skills/bug-report-writing/SKILL.md) | Write clear bug reports with reproduction steps and severity classification | thetestingacademy | 1.0.0 | 78 | [page](https://qaskills.sh/skills/thetestingacademy/bug-report-writing) |

## Custom

Written for this library on 2026-12-31, not from QASkills, so they are not in the counts above.

| Skill | Purpose |
|---|---|
| [error-contract-testing](skills/error-contract-testing/SKILL.md) | Error bodies and codes, check order, no effect after a rejection |
| [permission-matrix](skills/permission-matrix/SKILL.md) | Role by endpoint table that drives the tests, plus bypass cases |
| [idempotency-and-retry](skills/idempotency-and-retry/SKILL.md) | Duplicate requests, idempotency keys, lost responses, retries |

## Skipped: empty templates

These cover relevant topics, but contain the same generic text with only the topic name changed, and a code sample that is just a comment. 185 skills in the catalogue are like this, despite scores around 80. Installing them would make a topic look covered when it is not. "Covered by" is where this library handles the topic; a dash means it has no dedicated material.

| Skill | Covered by |
|---|---|
| [allure-reporting-advanced](https://qaskills.sh/skills/qaskills/allure-reporting-advanced) | `allure-report-generator` |
| [api-backward-compatibility](https://qaskills.sh/skills/qaskills/api-backward-compatibility) | `knowledge/contract-testing.md` |
| [api-fuzzing](https://qaskills.sh/skills/qaskills/api-fuzzing) | `negative-test-generator` |
| [api-rate-limit-testing](https://qaskills.sh/skills/qaskills/api-rate-limit-testing) | `api-gateway-testing` |
| [api-schema-evolution](https://qaskills.sh/skills/qaskills/api-schema-evolution) | `knowledge/contract-testing.md` |
| [api-versioning-testing](https://qaskills.sh/skills/qaskills/api-versioning-testing) | `knowledge/rest-api-testing.md` |
| [artillery-load-testing](https://qaskills.sh/skills/qaskills/artillery-load-testing) | `artillery-load` |
| [authentication-testing](https://qaskills.sh/skills/qaskills/authentication-testing) | `auth-bypass-tester` |
| [authorization-testing](https://qaskills.sh/skills/qaskills/authorization-testing) | `auth-bypass-tester` |
| [backward-compat-library](https://qaskills.sh/skills/qaskills/backward-compat-library) | `knowledge/contract-testing.md` |
| [burpsuite-security](https://qaskills.sh/skills/qaskills/burpsuite-security) | - |
| [chaos-engineering-advanced](https://qaskills.sh/skills/qaskills/chaos-engineering-advanced) | - |
| [codeql-security](https://qaskills.sh/skills/qaskills/codeql-security) | - |
| [concurrent-testing](https://qaskills.sh/skills/qaskills/concurrent-testing) | `race-condition-finder` |
| [contract-first-testing](https://qaskills.sh/skills/qaskills/contract-first-testing) | `knowledge/contract-testing.md` |
| [contract-testing-graphql](https://qaskills.sh/skills/qaskills/contract-testing-graphql) | `knowledge/graphql-testing.md` |
| [cookie-session-testing](https://qaskills.sh/skills/qaskills/cookie-session-testing) | `auth-bypass-tester` |
| [cors-security-testing](https://qaskills.sh/skills/qaskills/cors-security-testing) | `api-gateway-testing` |
| [data-integrity-testing](https://qaskills.sh/skills/qaskills/data-integrity-testing) | `knowledge/integration-database-testing.md` |
| [database-migration-testing](https://qaskills.sh/skills/qaskills/database-migration-testing) | `database-migration-test-generator` |
| [database-performance-testing](https://qaskills.sh/skills/qaskills/database-performance-testing) | - |
| [django-testing](https://qaskills.sh/skills/qaskills/django-testing) | `pytest-patterns` |
| [dotnet-testing](https://qaskills.sh/skills/qaskills/dotnet-testing) | - |
| [elasticsearch-testing](https://qaskills.sh/skills/qaskills/elasticsearch-testing) | - |
| [end-to-end-database](https://qaskills.sh/skills/qaskills/end-to-end-database) | `knowledge/integration-database-testing.md` |
| [error-handling-testing](https://qaskills.sh/skills/qaskills/error-handling-testing) | `error-contract-testing` |
| [event-sourcing-testing](https://qaskills.sh/skills/qaskills/event-sourcing-testing) | `kafka-event-driven-testing` |
| [express-testing](https://qaskills.sh/skills/qaskills/express-testing) | `supertest-api` |
| [faker-test-data](https://qaskills.sh/skills/qaskills/faker-test-data) | `test-data-factory` |
| [fastapi-testing](https://qaskills.sh/skills/qaskills/fastapi-testing) | `pytest-patterns` |
| [file-upload-testing](https://qaskills.sh/skills/qaskills/file-upload-testing) | - |
| [flask-testing](https://qaskills.sh/skills/qaskills/flask-testing) | `pytest-patterns` |
| [gatling-performance](https://qaskills.sh/skills/qaskills/gatling-performance) | - |
| [go-testing](https://qaskills.sh/skills/qaskills/go-testing) | - |
| [graphql-subscription-testing](https://qaskills.sh/skills/qaskills/graphql-subscription-testing) | `knowledge/graphql-testing.md` |
| [graphql-testing](https://qaskills.sh/skills/thetestingacademy/graphql-testing) | `knowledge/graphql-testing.md` |
| [grpc-testing](https://qaskills.sh/skills/qaskills/grpc-testing) | `knowledge/protocols.md` |
| [integration-testing-patterns](https://qaskills.sh/skills/qaskills/integration-testing-patterns) | `knowledge/integration-database-testing.md` |
| [jwt-security-testing](https://qaskills.sh/skills/qaskills/jwt-security-testing) | `auth-bypass-tester` |
| [laravel-testing](https://qaskills.sh/skills/qaskills/laravel-testing) | - |
| [load-balancer-testing](https://qaskills.sh/skills/qaskills/load-balancer-testing) | - |
| [locust-load-testing](https://qaskills.sh/skills/qaskills/locust-load-testing) | `locust-master-slave-docker` |
| [log-testing-patterns](https://qaskills.sh/skills/qaskills/log-testing-patterns) | - |
| [microservices-contract-testing](https://qaskills.sh/skills/qaskills/microservices-contract-testing) | `contract-testing-pact` |
| [mongodb-testing](https://qaskills.sh/skills/qaskills/mongodb-testing) | - |
| [msw-mock-service](https://qaskills.sh/skills/qaskills/msw-mock-service) | `msw-mocking` |
| [multi-tenant-testing](https://qaskills.sh/skills/qaskills/multi-tenant-testing) | `security-surface-checks` |
| [nestjs-testing](https://qaskills.sh/skills/qaskills/nestjs-testing) | `supertest-api` |
| [network-latency-testing](https://qaskills.sh/skills/qaskills/network-latency-testing) | - |
| [nock-http-mocking](https://qaskills.sh/skills/qaskills/nock-http-mocking) | `msw-mocking` |
| [oauth-security-testing](https://qaskills.sh/skills/qaskills/oauth-security-testing) | `auth-bypass-tester` |
| [openapi-test-generation](https://qaskills.sh/skills/qaskills/openapi-test-generation) | `knowledge/contract-testing.md` |
| [openapi-validation](https://qaskills.sh/skills/qaskills/openapi-validation) | `knowledge/contract-testing.md` |
| [opentelemetry-testing](https://qaskills.sh/skills/qaskills/opentelemetry-testing) | - |
| [pagination-testing](https://qaskills.sh/skills/qaskills/pagination-testing) | `knowledge/rest-api-testing.md` |
| [payment-testing](https://qaskills.sh/skills/qaskills/payment-testing) | - |
| [pipeline-testing](https://qaskills.sh/skills/qaskills/pipeline-testing) | - |
| [postman-newman-automation](https://qaskills.sh/skills/qaskills/postman-newman-automation) | `postman-api` |
| [property-based-testing](https://qaskills.sh/skills/thetestingacademy/property-based-testing) | - |
| [queue-message-testing](https://qaskills.sh/skills/qaskills/queue-message-testing) | `kafka-event-driven-testing` |
| [rails-testing](https://qaskills.sh/skills/qaskills/rails-testing) | - |
| [redis-testing](https://qaskills.sh/skills/qaskills/redis-testing) | - |
| [regression-test-selection](https://qaskills.sh/skills/qaskills/regression-test-selection) | `pr-test-coverage-review` |
| [retry-resilience-testing](https://qaskills.sh/skills/qaskills/retry-resilience-testing) | `idempotency-and-retry` |
| [risk-based-testing](https://qaskills.sh/skills/qaskills/risk-based-testing) | `test-strategy-design` |
| [search-testing](https://qaskills.sh/skills/qaskills/search-testing) | - |
| [secret-detection](https://qaskills.sh/skills/qaskills/secret-detection) | - |
| [semgrep-sast](https://qaskills.sh/skills/qaskills/semgrep-sast) | - |
| [serverless-testing](https://qaskills.sh/skills/qaskills/serverless-testing) | - |
| [sla-testing](https://qaskills.sh/skills/qaskills/sla-testing) | - |
| [smoke-test-suite](https://qaskills.sh/skills/qaskills/smoke-test-suite) | `production-smoke-suite` |
| [spec-compliance-testing](https://qaskills.sh/skills/qaskills/spec-compliance-testing) | `knowledge/contract-testing.md` |
| [spring-boot-testing](https://qaskills.sh/skills/qaskills/spring-boot-testing) | `rest-assured-api` |
| [sql-injection-testing](https://qaskills.sh/skills/qaskills/sql-injection-testing) | `owasp-security` |
| [sse-testing](https://qaskills.sh/skills/qaskills/sse-testing) | `streaming-api-testing` |
| [ssl-tls-testing](https://qaskills.sh/skills/qaskills/ssl-tls-testing) | - |
| [stress-testing-patterns](https://qaskills.sh/skills/qaskills/stress-testing-patterns) | `k6-performance` |
| [synthetic-monitoring](https://qaskills.sh/skills/qaskills/synthetic-monitoring) | - |
| [test-data-anonymization](https://qaskills.sh/skills/qaskills/test-data-anonymization) | `secure-test-data-engineer` |
| [test-isolation-strategies](https://qaskills.sh/skills/qaskills/test-isolation-strategies) | `api-gateway-testing` |
| [testcontainers-patterns](https://qaskills.sh/skills/qaskills/testcontainers-patterns) | `docker-testcontainers` |
| [webhook-testing](https://qaskills.sh/skills/qaskills/webhook-testing) | `knowledge/protocols.md` |
| [websocket-testing-advanced](https://qaskills.sh/skills/qaskills/websocket-testing-advanced) | `websocket-bug-finder` |
| [wiremock-testing](https://qaskills.sh/skills/qaskills/wiremock-testing) | `msw-mocking` |
| [xss-testing-patterns](https://qaskills.sh/skills/qaskills/xss-testing-patterns) | `owasp-security` |
| [zap-security-scanner](https://qaskills.sh/skills/qaskills/zap-security-scanner) | `owasp-security` |

## Skipped: other reasons

| Skill | Reason |
|---|---|
| [qa-testing-blueprints](https://qaskills.sh/skills/sinfallas/qa-testing-blueprints) | Delivers a different skill (`docker-trivy-keydb-hardening`, infrastructure) |
| [jwt-security](https://qaskills.sh/skills/atish53481/jwt-security) | Content is a single sentence. Covered by `auth-bypass-tester` and `knowledge/authentication-authorization.md` |
| [playwright-api-testing-framework-using-typescript](https://qaskills.sh/skills/omgutty/playwright-api-testing-framework-using-typescript) | Contains only its own description. Covered by `playwright-api` |
| [playwright-framework-web-api-accessibility-database-ci-cd-github-actions-docker-and-jenkins](https://qaskills.sh/skills/user_3Me1j2R2AR4AtzE2KPpDAnrGPMR/playwright-framework-web-api-accessibility-database-ci-cd-github-actions-docker-and-jenkins) | Contains only a feature list, no instructions |
| [python-playwright-pytest-suite](https://qaskills.sh/skills/mkjaswanth/python-playwright-pytest-suite) | UI-first starter project; API part covered by `pytest-patterns` |
| [analyze-risk](https://qaskills.sh/skills/bavithiranhardy14/analyze-risk) | Depends on files from its author's repository that are not included |
| [jmeter-jtl-performance-dashboard](https://qaskills.sh/skills/user_3GLkFVEAQcTlJW9qFzLclhtPqLS/jmeter-jtl-performance-dashboard) | Its script `analyze_jtl.py` is not delivered, so it cannot run |
| [security-vapt-100-tools](https://qaskills.sh/skills/user_3GAtoxVlTbRZba2vpTPaK2SzEMv/security-vapt-100-tools) | Front end for a third-party scanner service on localhost:3337, which was not reviewed; active attack tooling |
| [vapt-security-scanner-100-tools](https://qaskills.sh/skills/user_3GAtoxVlTbRZba2vpTPaK2SzEMv/vapt-security-scanner-100-tools) | Duplicate of `security-vapt-100-tools` |
| [web-infra-vapt-skill](https://qaskills.sh/skills/user_3GAtoxVlTbRZba2vpTPaK2SzEMv/web-infra-vapt-skill) | Marketing description only; the workflow itself is missing |
| [distributed-load-testing-with-locust-docker](https://qaskills.sh/skills/bavithiranhardy14/distributed-load-testing-with-locust-docker) | Identical file to `locust-master-slave-docker` |
| [distributed-load-testing-with-locust-docker-fork](https://qaskills.sh/skills/bavithiranhardy14/distributed-load-testing-with-locust-docker-fork) | Fork of the same skill; not downloaded |
| [test-plan-instructions-api](https://qaskills.sh/skills/user_3G0L67Axl6CHXynXCrAnpG6HE4W/test-plan-instructions-api) | Generic plan template, no API content; refers to a missing template file. Covered by `test-plan-generation` |
| [test-plan-instructions](https://qaskills.sh/skills/user_3AG3Azgv7YSVCcWHF89CwTlkLWj/test-plan-instructions) | Same text as `test-plan-instructions-api` |
| [test-plan-instruction](https://qaskills.sh/skills/user_3IqJXmoXi7z5x65rnAiokKj1btV/test-plan-instruction) | Overlaps `test-plan-generation` |
| [test-plan-skill](https://qaskills.sh/skills/user_3FweoT11hERwmJk4zdZRHI2pI2T/test-plan-skill) | Overlaps `test-plan-generation` |
| [manual-test-case-generator](https://qaskills.sh/skills/user_3HPCBVoYLahO4cjKVFw0uGNQxef/manual-test-case-generator) | Overlaps `test-case-generator-user-stories`; fixed CSV format differs from the required one |
| [fetch-and-reuse-existing-test-cases](https://qaskills.sh/skills/user_3KsPu0HHKSELc5uLZYMkvVRyi1H/fetch-and-reuse-existing-test-cases) | Test-case library lookup, not API testing |
| [test-data-generation](https://qaskills.sh/skills/thetestingacademy/test-data-generation) | Overlaps `test-data-factory` |
| [pytest-best-practices](https://qaskills.sh/skills/thetestingacademy/pytest-best-practices) | Overlaps `pytest-patterns` |
| [search-quality-tester](https://qaskills.sh/skills/Pramod/search-quality-tester) | Browser UI based |
| [error-message-reviewer](https://qaskills.sh/skills/Pramod/error-message-reviewer) | Reviews UI messages |
| [debugging-strategies](https://qaskills.sh/skills/thetestingacademy/debugging-strategies) | Mostly browser debugging; overlaps `flaky-test-doctor` |
| [checkly-monitoring-as-code](https://qaskills.sh/skills/thetestingacademy/checkly-monitoring-as-code) | Specific to the Checkly service |
| [playwright-advance-e2e](https://qaskills.sh/skills/thetestingacademy/playwright-advance-e2e) | Browser framework; API part covered by `playwright-api` |
| [mabl-testing](https://qaskills.sh/skills/thetestingacademy/mabl-testing) | Commercial UI-first platform |
| [testrigor-testing](https://qaskills.sh/skills/thetestingacademy/testrigor-testing) | Commercial UI-first platform |
| [ai-test-generation](https://qaskills.sh/skills/thetestingacademy/ai-test-generation) | General unit-test generation |
| [claude-code-qa](https://qaskills.sh/skills/qaskills/claude-code-qa) | General Claude Code advice |
| [copilot-testing-patterns](https://qaskills.sh/skills/thetestingacademy/copilot-testing-patterns) | For GitHub Copilot |
| [cursor-testing-patterns](https://qaskills.sh/skills/thetestingacademy/cursor-testing-patterns) | For Cursor |
| [sdet-interview-prep](https://qaskills.sh/skills/thetestingacademy/sdet-interview-prep) | Career content |
| [security-ownership-map](https://qaskills.sh/skills/openai/security-ownership-map) | Git ownership analysis, not testing |
| [clerk-auth-testing](https://qaskills.sh/skills/thetestingacademy/clerk-auth-testing) | Specific to the Clerk service |
| [jira-qa-workflows](https://qaskills.sh/skills/thetestingacademy/jira-qa-workflows) | Jira process, not API testing |
| [testrail-test-management](https://qaskills.sh/skills/thetestingacademy/testrail-test-management) | Specific to TestRail |
| [drizzle-orm-testing](https://qaskills.sh/skills/thetestingacademy/drizzle-orm-testing) | Specific to Drizzle ORM internals |
| [supabase-testing](https://qaskills.sh/skills/thetestingacademy/supabase-testing) | Specific to Supabase |

## Failed

None. Every skill requested through the CLI downloaded successfully.

## Not API testing

Judged from name and description: UI, mobile, visual, accessibility, unit testing, AI evaluation, career and other topics.

a11y-automation-axe, ab-testing-validation, academic-cv-builder, accessibility-a11y-enhanced, accessibility-audit-axe-core-plus-the-pass-axe-cannot-do, accessibility-auditor, accessibility-manual-audit, afl-fuzzing, agent-browser, agentic-testing, ai-agent-eval, ai-model-testing, ai-release-guardian, ai-system-quality-engineer, ai-test-orchestration, alerting-testing, angry-user-simulator, angular-testing, anti-hallucination-qa-engineering-for-vwo-login-testing, appium-mobile, appium-mobile-testing, appium-python-mobile-testing, application-form-filler, approval-testing, ar-vr-testing, audit-website, automation-interview-prep, automation-tester-resume-optimizer, autonomous-qa-workflow-skill-testchimp, axe-accessibility, bdd-cucumber, bdd-gherkin-patterns, behat-bdd-testing, behave-bdd-testing, blockchain-smart-contract-testing, browser-agent-qa-testing, browser-extension-testing, browser-use, browserbash, browserstack-testing, bun-testing, canary-deployment-testing, capybara-testing, career-changer-translator, cargo-fuzz-testing, cdn-cache-testing, changelog-test-mapper, chaos-testing-kubernetes, chrome-devtools-mcp-performance, ci-pipeline-optimizer, ci-test-sharding-parallelization, cicd-pipeline, cicd-pipeline-advanced, code-coverage, code-review-excellence, coding-agent-checks-its-own-ui-changes-before-a-pr-ui-verify, cognitive-load-analyzer, cold-email-writer, compliance-as-code, component-isolation-testing, configuration-testing, console-error-hunter, cover-letter-generator, creative-portfolio-resume, cron-job-testing, cross-browser-testing, csp-security-testing, cursor-skill-authoring, cypress-component-testing, cypress-component-v14, cypress-e2e, dark-mode-bug-finder, dark-mode-testing, data-pipeline-testing, dead-link-detector, deepeval-llm-evaluation, dependency-vulnerability-scanner, desktop-app-testing, detox-mobile, detox-react-native, devin-ai-testing, devops-engineer-resume-optimizer, distributed-tracing-testing, dns-testing, docker-testing, e2e-testing-claude-code, e2e-testing-patterns, edge-computing-testing, email-testing, empty-state-reviewer, ephemeral-environment-testing, error-boundary-tester, eslint-testing, espresso-android, executive-resume-writer, explain-me, exploratory-test-charter-generator, feature-flag-testing, firecrawl-qa, first-time-user-tester, flaky-test-quarantine, flutter-testing, form-validation-breaker, frontend-performance, gauge-testing, gdpr-compliance-testing, geb-testing, gh-fix-ci, github-actions-testing, golden-file-testing, hipaa-compliance-testing, i18n-testing, image-processing-testing, infrastructure-drift-detection, interview-prep-generator, iot-device-testing, jasmine-testing, javascript-testing-patterns, jest-mocking-patterns, jest-unit, job-description-analyzer, junit5-testing, kane-cli-the-validation-layer-for-ai-coding-agents, karma-testing, kotlin-testing, kubernetes-testing, langfuse-llm-observability, laravel-dusk-testing, lettuce-bdd-testing, libfuzzer-testing, license-compliance-testing, lighthouse-performance, linkedin-profile-optimizer, llm-output-testing, llm-security-testing, loading-state-tester, localization-bug-finder, maestro-mobile, memory-leak-detector, memory-profiling, mo-ai-qa-bug-bash, mobile-accessibility-testing, mobile-device-farm, mobile-gesture-tester, mobile-performance-testing, momentic-browser-e2e-tests, mstest-testing, mutation-test-generator, mutation-testing, mutation-testing-advanced, my-qa-skill, my-qa-skill-madhur, myskill-md, nemojs-testing, nextjs-testing, nightwatchjs-testing, notification-spam-detector, nunit-testing, offer-comparison-analyzer, offline-mode-tester, openai-evals-trace-grading, oss-fuzz-integration, pa11y-accessibility-ci, page-speed-critic, pci-dss-testing, pdf-generation-testing, pdf-testing-skill, percy-visual-regression, performance-budget-testing, periscope-e2e-qa-testing-for-web-apps-spas, phpunit-testing, playwright-agents, playwright-cli, playwright-cli-agent-loop, playwright-cli-automation, playwright-company1, playwright-e2e, playwright-locator-filter, playwright-mobile-web, playwright-multi-tab-handling, playwright-network-testing, playwright-page-evaluate, playwright-skill-enhanced, playwright-test-step, playwright-visual-ai, playwright-visual-regression-testing-stop-flaky-screenshot-diffs-ui-verify, playwright-visual-testing, playwright-visual-testing-fork, portfolio-case-study-writer, pr-test-impact-analyzer, prompt-testing, promptfoo-llm-red-teaming, protractor-testing, puppeteer-automation, puppeteer-testing, pwa-testing, python-appium-mobile-testing, python-testing-patterns, python-unittest, qa-agent-claude, qa-linkedin-profile-optimizer, qa-project-portfolio-builder, qa-tester-resume-optimizer, qaskills-analytics-check, qe-intel-refinement, qe-story-backlog-refinement, quality-gates-ci, rag-evaluation-metrics, rag-regression-testing, ragas-rag-evaluation, react-testing-library, real-time-collaboration-testing, reference-list-builder, release-readiness-checklist, remix-testing, responsive-layout-breaker, responsive-testing-automation, resume-ats-optimizer, resume-bullet-writer, resume-formatter, resume-quantifier, resume-section-builder, resume-tailor, resume-version-manager, rspec-testing, ruby-testunit, rust-testing, salary-negotiation-prep, sarif-analysis, screenshot-baseline-generator, screenshot-capture, screenshot-testing-ci, screenshot-visual-diff, selenide-testing, selenium-advance-pom, selenium-grid-parallel, selenium-java, selenium-to-playwright-migration, self-healing-locators-strategy, sentry-error-monitoring, serenity-bdd-testing, session-based-exploratory-testing, shadcn-component-testing, skill-md, snapshot-testing, soc2-compliance-testing, specflow-testing, static-analysis-custom-rules, storybook-testing, storybook-visual-regression-testing-deterministic-stories-ui-verify, svelte-testing, swift-testing, tanstack-query-testing, tdd-patterns, tdd-red-green-refactor, terraform-testing, test-architecture-patterns, test-coverage-optimization, test-debt-calculator, test-documentation-generator, test-doubles-patterns, test-driven-development, test-environment-management, test-fixture-patterns, test-flakiness-detection, test-hermetic-patterns, test-impact-analysis, test-metrics-kpis-dashboards, test-migration-framework, test-observability, test-parameterization, test-suite-performance, testcafe-testing, testing-in-production, testng-testing, testsy-qa, tiered-model-orchestration, turborepo-monorepo-testing, uk49s-predictions-for-today, unit-test-generation, ux-friction-logger, vercel-edge-testing, verification-before-completion, vibe-check, vibe-testing, visual-regression, vitest, vitest-browser-mode-visual-regression-testing-ui-verify, vitest-migration, vitest-testing, voice-assistant-testing, vue-test-utils, vue-testing-utils, wasm-testing, wcag-accessibility-testing, web-vitals-testing, webapp-testing, webdriverio-e2e, webdriverio-testing, webnovel-assistant, webnovel-assistant-target, xcuitest-ios, xray-zephyr-jira-testing, xunit-testing, yara-rule-testing
