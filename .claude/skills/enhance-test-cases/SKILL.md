---
name: enhance-test-cases
description: Enhance existing API test cases or generate complete new ones from API requirements, OpenAPI contracts, BRDs, workflows, or existing QA workbooks using the installed API testing skills.
---

# Enhance API Test Cases

Use this skill to create or enhance API test cases while keeping business traceability and simple BA-readable language.

## Analyze first

Read the BRD, complete business workflow, OpenAPI or GraphQL contract, event schemas, API examples, and existing workbook. Identify:

- endpoints, methods, parameters, headers, authentication, and roles;
- request and response schemas, required fields, types, formats, and defaults;
- status codes, error bodies, validation rules, pagination, sorting, filtering, and versioning;
- state changes, idempotency, concurrency, retries, webhooks, and asynchronous events;
- tenant/entity isolation, rate limits, CORS, sensitive data, and audit records.

Use the API library in `.claude/skills/apis/` when relevant: its `SKILL.md` has a table that picks the specialists for a task, in `skills/<name>/SKILL.md`. Narrow topics are in `extra/<name>/SKILL.md`. Open them with Read.

## Test-case coverage

Generate cases for every important endpoint and business flow:

- valid requests and response schema checks;
- missing, null, empty, wrong type, wrong format, and boundary values;
- unauthorized, forbidden, expired, malformed, and cross-role requests;
- tenant/entity isolation and object-level authorization;
- duplicate, retry, replay, concurrency, and idempotency behavior;
- pagination, sorting, filtering, search, and empty results;
- state transitions and invalid state changes;
- contract compatibility, unknown fields, version changes, and deprecation;
- timeouts, downstream errors, partial failure, and retry behavior;
- events, webhooks, Kafka/stream messages, and eventual consistency;
- security headers, CORS, rate limits, and safe error responses.

Use the default scenario rule unless the workbook defines another rule: standard 7 cases, deep 10 cases, and critical 13 cases, with functional, negative, and edge coverage in each group.

Each test case must include method, endpoint, headers, request data, expected status, expected response fields, state or database effect when applicable, cleanup, requirement ID, and automation level. Use `API` by default and `Both` when a UI flow must also be verified.

## Output rules

Preserve the supplied workbook's format and traceability. Keep words simple. For every assumption, write an example and identify the BA or API-owner decision needed. Never expose real tokens, credentials, personal data, or production secrets.
