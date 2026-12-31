# Test design: techniques, categories and checklist

Ideas for section 5 of `SKILL.md`. One technique alone leaves gaps: combine them, then go through every category that applies. For format, steps, expected results and the number of cases, `SKILL.md` and the source win.

## Techniques

| Context contains | Technique | How to apply |
|---|---|---|
| Input with ranges, lengths, dates, counts | **Boundary Value Analysis** | Three cases per limit: the limit and one step on each side. For length 1-50: 0, 1, 2 and 49, 50, 51. The nominal value belongs to Equivalence Partitioning. |
| Input with classes of values | **Equivalence Partitioning** | One case per valid and invalid class (valid number, negative, zero, decimal, text, empty, special chars). Don't repeat cases within a class. |
| Several conditions combine into outcomes (eligibility, pricing, permissions) | **Decision Table** | List conditions x rules; one case per column; collapse impossible/identical columns. |
| Object with lifecycle (order, ticket, request: Draft > Submitted > Approved > Rejected) | **State Transition** | Cover every valid transition, plus invalid transitions (approve a Draft), and repeated/reverse transitions. |
| Multi-step user journey | **Use-case / Scenario** | Main flow, each alternate flow, each exception flow, resume/cancel/back mid-way. |
| Many parameters with several values each (browser x role x language) | **Pairwise / Combinatorial** | Cover every pair of values at least once instead of full cartesian product. |
| Roles / permissions | **Role-Permission Matrix** | Role x action grid: allowed, denied, and cross-tenant/other-user data. |
| Data from DB, files, import/export | **Data-driven / CRUD** | Create, read, update, delete, list, search, filter, sort, paginate, import/export, duplicates, empty set, large set. |
| Unclear or high-risk area | **Error Guessing / Exploratory** | Past bug patterns, "what would a careless user do", interrupted operations. |
| Risky or large scope | **Risk-based prioritization** | Priority = impact x likelihood; P1 = money, data loss, security, core flow. |

## Test Categories and What To Cover

### Happy path (positive)
Valid data, expected role, normal order. One per main flow and per role. Confirm result, persisted data, notifications, audit log, UI feedback.

### Negative path
- Required fields empty / whitespace only / null
- Wrong type (text in number, letters in date), invalid format (email, phone, ID)
- Out-of-range values, unknown enum value, nonexistent ID
- Duplicate submission, duplicate unique value
- Violated business rule (deadline passed, insufficient balance, wrong state)
- Unauthorized or expired session; action by wrong role
- Dependency failure: service down, timeout, 4xx/5xx; verify the error message is clear and no partial data is saved

### Boundary
Apply BVA to every limit: length, numeric range, date/time (start = end, end before start, today, midnight, leap day, DST), file size, list count, page size, rate limit, retry count.

### Edge cases
- Empty state, single item, maximum items
- Leading/trailing spaces, mixed case, Unicode, Arabic/RTL, emoji, very long text
- Special characters (`' " < > & % \ /`), copy-paste, autofill
- Double click / rapid resubmit, back/forward/refresh mid-flow, multiple tabs, concurrent edits by two users
- Timezone, locale, currency, rounding, decimal separators
- Network drop mid-request, session expiry mid-form, browser close
- Data that exists but is soft-deleted, archived, or inactive

### Security
- **AuthN**: login brute force/lockout, weak password, session fixation, token expiry/reuse, logout invalidates session
- **AuthZ**: horizontal (access another user's record by changing ID, IDOR/BOLA), vertical (low role calls admin action, BFLA), direct URL/API access bypassing UI
- **Injection**: SQLi, XSS (stored/reflected/DOM), command, template, header, CSV/formula injection
- **Input/files**: upload of wrong type, double extension, oversized, malicious content, path traversal
- **Data exposure**: sensitive data in responses, URLs, logs, errors, stack traces; mass assignment; verbose errors
- **Transport/config**: HTTPS only, secure/HttpOnly cookies, CORS, CSRF, security headers, rate limiting
- **Business logic abuse**: skip a step, replay a request, tamper price/quantity/status, race conditions

(Only test systems you are authorized to test.)

### Performance
- Response time of key actions under normal load (state the target, e.g. p95 < 2 s)
- Load (expected users), stress (beyond limit), spike, soak (long duration)
- Large data: big lists, search/filter/sort on large tables, bulk import/export, big file upload
- Pagination and lazy loading, N+1 calls, payload size, caching
- Degradation: behavior at limit, recovery after load, timeouts

### Usability / UI
Labels, placeholders, validation message wording and position, required markers, tab order, focus, keyboard-only use, loading and empty states, confirmation on destructive actions, responsive layouts, consistency with design.

### Accessibility
Screen reader labels, contrast, focus visibility, keyboard navigation, error announcement, zoom to 200%.

### Compatibility & localization
Browsers, devices, screen sizes, English/Arabic (RTL mirroring, mixed text), date/number formats.

### Integration / API
Status codes (200/201/204/400/401/403/404/409/422/429/500), schema and types, required/optional/extra fields, idempotency, pagination, filtering, versioning, contract unchanged, data consistent across systems.

### Data integrity & recovery
Transactions are atomic, no orphan records, audit trail, backup/restore, retry after failure, concurrent updates (last-write-wins vs conflict message).

## Coverage Checklist (before finishing)

- [ ] Every requirement/acceptance criterion has at least one case
- [ ] Every role has happy path and denied-action cases
- [ ] Every input has valid, invalid, empty, and boundary cases
- [ ] Every state and transition (valid and invalid) covered
- [ ] Each error message and validation rule has a case that triggers it
- [ ] Security cases for every input, ID in URL/API, and role boundary
- [ ] Performance case for every list, search, upload, and bulk action
- [ ] Empty, single, and max data states covered
- [ ] Every open question is in the Questions table

## Common Mistakes

- Only happy path plus a few invalid inputs; no boundaries
- Vague expected results ("works correctly")
- Testing BVA values but not the error message or that nothing was saved
- Skipping role/permission cases because "UI hides the button" (test the API/URL too)
- Cartesian explosion instead of pairwise
- Duplicates: five cases in the same equivalence class
