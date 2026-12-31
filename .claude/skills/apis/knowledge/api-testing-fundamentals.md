# API testing fundamentals

## What a complete check looks at

A status code alone is weak evidence. For each request, assert as many of these as the contract defines:

1. **Status** - the exact code, not "2xx".
2. **Body** - schema (types, required fields, no unexpected fields) and values.
3. **Headers** - `Content-Type`, plus `Location`, `ETag`, `Cache-Control`, `Allow`, `Retry-After` where relevant.
4. **State** - read the resource back. A 200 on PATCH does not prove the change was saved, and a 403 does not prove it was not.
5. **Side effects** - events, emails, audit rows, related records.
6. **Absence** - no passwords, tokens, internal ids, stack traces.

## Order of work

Risk first: authentication and authorization, money or irreversible actions, data integrity, then breadth.

1. Smoke: is the service up and can each role log in?
2. Happy path for every endpoint.
3. Authorization matrix: every role against every endpoint.
4. Validation: one invalid field at a time, from an otherwise valid request.
5. Boundaries, state and concurrency.
6. Performance, once behavior is correct.

## Oracles: where expected results come from

In order: explicit requirement or contract, then documented standard (HTTP RFC 9110, JSON Schema), then source code, then consistency with sibling endpoints. Source code shows what the API *does*, not what it *should do*: a test derived only from code cannot find a requirement defect, so label it as such.

No oracle means a question for the owner, not an invented assertion.

## Test independence

- Each test creates its own data with unique values and cleans up after itself, including when it fails.
- No test relies on another's order or leftovers.
- For asynchronous results, poll for the condition with a deadline. Never sleep for a fixed time.
- Assert on "contains my record", not on total counts, when the environment is shared.
