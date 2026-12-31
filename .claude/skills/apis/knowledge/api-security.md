# API security testing (OWASP API Security Top 10, 2023)

**Authorized targets only.** Follow the safety gate in `../SKILL.md`. Use your own accounts and data, stop at proof (one record, not a dump), and never keep real user data as evidence.

| Risk | What to test | Evidence of a problem |
|---|---|---|
| API1 Broken object level authorization | User B's valid token on user A's object, all methods, nested and bulk ids | B reads or changes A's object |
| API2 Broken authentication | Token cases, JWT tampering, login throttling, reset flow, revocation | A bad token is accepted; unlimited guesses |
| API3 Broken object property level authorization | Extra fields on write; per-role fields on read | Privileged field saved, or sensitive field returned |
| API4 Unrestricted resource consumption | Page size, body size, upload size, nesting, rate limits, costly operations (SMS, export) | No cap, no 429 |
| API5 Broken function level authorization | Low role on admin endpoints and methods | A denied function works |
| API6 Unrestricted access to sensitive business flows | Automating buying, booking, referral, comment flows | No limit where the business needs one |
| API7 Server-side request forgery | URL inputs (webhook, avatar, import) aimed at a listener you control | The server calls an address it should not |
| API8 Security misconfiguration | Error detail, CORS, TLS, headers, methods, debug routes, default credentials | See below |
| API9 Improper inventory management | Old versions, undocumented routes, test hosts, exposed docs | Live endpoint missing from the spec, or an old version without the fix |
| API10 Unsafe consumption of APIs | Stub the third party: malformed, oversized, malicious or redirected replies | Data trusted without validation |

Details for API1, 2, 3 and 5 are in `authentication-authorization.md`.

## Injection

Not a separate item in the 2023 API list, still required. Compare a neutral value with a probe and look for a **difference**, not just an error.

- SQL: `'`, then a true and a false condition; a timing probe only when authorized.
- NoSQL: an object where a string is expected, `{"$ne": null}`.
- Command, template, path: `;id`, `{{7*7}}`, `../`.
- Stored markup: `<script>` should come back as data in JSON. It is a defect of the page that renders it unless the API promises to sanitize.

A 400, or the text stored and returned literally, is a pass. A 500 needs a look, but alone does not prove injection.

## Rate limiting

Send slightly more than the documented limit, no more. Expect 429 with `Retry-After`, then recovery after the window. Check the limit is per account or key and cannot be reset with a fake `X-Forwarded-For`. If no limit is documented, report an observation.

## Configuration checks

- CORS: an untrusted `Origin` is not reflected together with `Access-Control-Allow-Credentials: true`; `null` is not trusted.
- `Strict-Transport-Security` over HTTPS, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` on sensitive responses.
- No version banners (`X-Powered-By`, detailed `Server`), no stack traces.
- `/docs`, `/metrics`, `/debug`, `/actuator`, `/.env` are not publicly exposed by accident.

Browser-page headers such as CSP matter little for a pure JSON API: rate them low.

## Severity

Rate by impact and ease of use on the real system. Demonstrated cross-user access or auth bypass is high or critical; a missing header is low or informational. Separate **confirmed** (reproduced) from **suspected** (seen in code or by inference). This work is not a penetration test, and the report must say so.
