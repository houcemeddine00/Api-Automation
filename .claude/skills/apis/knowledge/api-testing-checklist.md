# API testing checklist

Use it to find gaps. For each endpoint mark: covered (test id), gap, or not applicable (reason).

## Per endpoint

**Functional**
- [ ] Success with all fields, and with required fields only
- [ ] Exact status, strict response schema, values, `Content-Type`
- [ ] State confirmed by reading back
- [ ] Business rules, each with its source

**Negative**
- [ ] Each required field missing; null; empty; wrong type; bad format; bad enum
- [ ] Malformed JSON, empty body, wrong `Content-Type`
- [ ] Unsupported method; unknown and malformed id
- [ ] Rejected requests change nothing

**Boundary and edge**
- [ ] min - 1, min, max, max + 1 for each limit
- [ ] Unicode, special characters, whitespace
- [ ] Dates and time zones, if any
- [ ] Concurrent and duplicate requests on writes

**Access**
- [ ] Every role, and anonymous
- [ ] Missing, malformed, expired and revoked token
- [ ] Another user's object: read, write, delete, list
- [ ] Protected fields not writable; sensitive fields not returned

## Collections
- [ ] Pagination walk with no duplicates or gaps; size limits
- [ ] Sort both directions; each filter; combinations; empty result
- [ ] Lists respect permissions

## Whole API
- [ ] Error format is consistent
- [ ] Spec and implementation match in both directions
- [ ] Rate limits, body size limits, CORS, headers
- [ ] Old versions and undocumented routes
- [ ] Critical flows from start to finish
- [ ] Past defects have tests
- [ ] Database state, transactions, async results
- [ ] Performance against agreed targets

## The suite itself
- [ ] Tests run alone, in any order and in parallel
- [ ] Data is cleaned up, also after failures
- [ ] No fixed waits, no secrets in code or reports
- [ ] Failure messages show request and response, redacted
