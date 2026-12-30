# Review checklist

Apply each item where the BRD, the specification or a cited risk makes it relevant. Mark a whole dimension "not applicable" only with a reason.

## Fifteen questions for each test case

1. Does it validate an actual business requirement?
2. Is the endpoint correct?
3. Is the HTTP method correct?
4. Is the payload valid for the scenario? (A negative case has one invalid thing only.)
5. Are all required headers included?
6. Is the expected status the one that the specification gives?
7. Are the response assertions sufficient? (Status alone is not.)
8. Are the business rules actually checked, with exact values?
9. Is persistence verified where the operation changes data? (After a rejected write: is the state unchanged?)
10. Are authorization restrictions validated?
11. Which important negative scenarios are missing?
12. Which edge cases are missing?
13. Does another case check the same thing?
14. Can it be automated reliably?
15. Does it depend on another endpoint or another test case without saying so?

## Classification

Use the first row that applies.

| Classification | When |
|---|---|
| NOT TRACEABLE | No requirement or documented API behavior supports it |
| INCORRECT | Endpoint, method, payload, status or expected result contradicts a source |
| DUPLICATED | Another case checks the same condition and the same result; name that case |
| INCOMPLETE | It cannot be executed or judged as written: missing steps, data or expected result |
| PARTIALLY VALID | It is correct as far as it goes, but leaves part of its own objective unchecked |
| VALID | It is correct and checks its whole objective |

Two cases that share an input class but use different boundary values are not duplicates.
A case whose expected result depends on a document contradiction is judged against the source that prevails, with the question ID in its findings.

## A. Functional

Happy path, CRUD, status, body, headers, business logic, exact calculations and rounding, persistence, pagination, sorting, filtering, search, combinations of filters, entity relationships, every allowed status transition.

## B. Negative

Missing required parameters and fields, wrong types, wrong formats, invalid enum values, null, empty, malformed JSON, unsupported methods, invalid headers and content type, invalid and unknown identifiers, duplicate requests, expired authentication, wrong credentials, every forbidden status transition.

## C. Boundary and edge

For each documented limit: the limit, just below it and just above it. Empty arrays, large payloads, special characters, Unicode, date limits, timezones, first/last/beyond-last page, concurrent requests, double submission, unexpected response structures.

## D. Authentication and authorization

Build a role by endpoint matrix, including the anonymous caller, and give each cell its expected status and source. Then: expired token, invalid token, resource ownership, restricted resources, privilege escalation, isolation between users (in single reads, in lists, in writes and in exports).

## E. Security (OWASP API Security Top 10, 2023)

| Risk | Look for |
|---|---|
| API1 Object level authorization | Another user's ID in each path, query and body |
| API2 Authentication | Expired, tampered or missing tokens; brute force on login |
| API3 Object property level authorization | Extra fields in a request (role, price, total, status, owner); sensitive fields in a response |
| API4 Resource consumption | Page size, payload size, array length, rate limits |
| API5 Function level authorization | Admin operations called by each lower role |
| API6 Sensitive business flows | Automated abuse of a flow such as ordering or discounts |
| API7 Server-side request forgery | Any field that accepts a URL |
| API8 Misconfiguration | Error detail, stack traces, CORS, methods left enabled |
| API9 Inventory | Undocumented, old or test endpoints |
| API10 Consumption of other APIs | Invalid or failed responses from a dependency |

Also injection, and sensitive data in URLs or error messages. Design these cases for authorized environments only.

## F. Integration

API to database consistency, dependencies between APIs, workflows across services, transactions and rollback, data integrity, eventual consistency (wait on a condition, not a fixed time), failure and timeout of each dependency.

## G. Performance

Decide whether response time, throughput, concurrency, load, stress, spike, soak and resource scenarios are required. Take thresholds from the documents. Where a requirement has no number, the case is `NEEDS CLARIFICATION`.

## Severity

| Severity | Meaning |
|---|---|
| CRITICAL | Business-critical API functionality is not tested, or is tested incorrectly |
| HIGH | Important business logic, authorization, security or integration scenario is missing |
| MEDIUM | Missing negative or edge scenario, or incomplete response validation |
| LOW | Minor duplication, documentation or test case quality issue |

## Automation readiness

Ask: is it deterministic; is its data reproducible; can its preconditions be set up through the API; can the result be asserted; does it need cleanup; is authentication reusable; can it run alone and in parallel; does the environment support it?

| Readiness | When |
|---|---|
| READY | It can be implemented as written |
| READY WITH MODIFICATIONS | It needs a stated change, such as its own test data |
| BLOCKED | Something external is missing: an answer, an environment, a hook, a stub. Name it and who can provide it |
| NOT AUTOMATABLE | An automated check cannot judge it, or it should not run in this suite. Say what to do instead |

For Playwright TypeScript, check the fit with `APIRequestContext`, fixtures, hooks, auth management, factories, configuration, assertions, reporting and environments. Expected style: TypeScript, Arrange-Act-Assert, reusable clients, independent tests, secrets in environment variables, no `waitForTimeout`.
