# REST API testing

## Method semantics

| Method | Safe | Idempotent | Check |
|---|---|---|---|
| GET / HEAD | Yes | Yes | No state change; HEAD returns GET's headers and no body |
| POST | No | No | 201 with `Location` when a resource is created; a duplicate submit is handled as specified |
| PUT | No | Yes | Full replacement: what happens to omitted fields? Same request twice gives the same state |
| PATCH | No | Not guaranteed | Only sent fields change; `null` versus omitted; empty body |
| DELETE | No | Yes (state) | 204 or 200, then GET gives 404 or 410; second DELETE as specified |
| OPTIONS | Yes | Yes | `Allow` header; CORS preflight |

Idempotent describes the server state, not the response: a second DELETE may correctly return 404.

## Status codes worth separating

| Code | Meaning | Common confusion |
|---|---|---|
| 400 / 422 | Malformed / well-formed but invalid | Either is valid; the API must be consistent |
| 401 / 403 | Not authenticated / not allowed | 401 should carry `WWW-Authenticate` |
| 403 / 404 | Forbidden / hidden or missing | 404 for other users' objects avoids confirming they exist |
| 405 | Method not allowed | Must include `Allow` |
| 406 / 415 | Cannot produce / cannot read the media type | `Accept` versus `Content-Type` |
| 409 / 412 | State conflict / failed precondition | 412 goes with `If-Match` |
| 429 | Rate limited | Should include `Retry-After` |
| 5xx | Server fault | Never correct for bad client input |

## Pagination

Pages: first, middle, last, one past the last, empty collection. Size: 1, default, maximum, maximum + 1, 0, negative, non-numeric. Then check:

- walking every page returns each record exactly once;
- order is stable when many rows share the sort value (needs a unique tie-breaker);
- offset paging skips or repeats rows when data is inserted mid-walk; cursor paging should not;
- a tampered or expired cursor gives a 4xx, not a 500;
- totals and next/previous links agree with the data, and respect the caller's permissions.

## Sorting, filtering, search

- Sort ascending and descending, by each documented field, with nulls and mixed case. An unknown field is rejected or ignored as documented.
- Compare filtered results both ways: every returned row matches, and known matching rows are not missing.
- Combine filters; send repeated parameters, empty values and encoded characters (`%`, `+`, `&`).
- Search: no match, partial, case, accents, special characters, very long terms.

## Related resources

Create a child with a missing parent; delete a parent that has children (block, cascade or orphan, as specified); move a child to another parent; request an existing child under the wrong parent (`/users/1/orders/{order of user 2}`).

## Concurrency control and retries

- `ETag` with `If-Match`: a stale tag gives 412 and no write.
- `Idempotency-Key`: same key and body returns the original result once; same key with a different body is rejected; two simultaneous requests create one record.
- `If-None-Match` gives 304 with no body.

## Versioning

Check the default version, each supported version, an unknown one, and that deprecated versions still behave and announce it (`Deprecation`, `Sunset`) if that is documented.
