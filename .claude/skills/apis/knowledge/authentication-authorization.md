# Authentication and authorization

Authentication: who are you (401)? Authorization: may you do this (403, or 404 to hide existence)? Test them separately.

## Token cases

Every protected endpoint must reject each of these. "Missing token" alone is the weakest check.

| Case | Note |
|---|---|
| Missing header | |
| Wrong scheme, or token without a scheme | `Basic`, bare token |
| Malformed or truncated | |
| Expired | Needs a short-lived or pre-expired token |
| Signed with another key | |
| Revoked: after logout, password change, user deletion | Often forgotten |
| Valid, for another environment or audience | |
| Token in the query string | Should not be accepted; URLs are logged |

**JWT:** `alg: none`; RS256 changed to HS256 using the public key; altered payload with the old signature; missing `exp`; `kid` or `jku` pointing elsewhere; no sensitive data in the payload, which is readable by anyone.

**Refresh tokens:** rotated on use; reuse of an old one is refused and, ideally, revokes the family; not accepted as an access token.

**OAuth 2 / OIDC:** exact `redirect_uri` match; `state` verified; PKCE enforced for public clients; code single-use and short-lived; scopes enforced by the API.

**Login:** identical status, body and timing for unknown user and wrong password; throttling or lockout; same for password reset. Non-string credentials (`{"$ne": null}`, arrays) are rejected.

**Cookies / sessions:** `HttpOnly`, `Secure`, `SameSite`; the session id changes at login; the server invalidates it at logout.

## Role matrix (function level, BFLA)

List every endpoint and method against every role, including anonymous. Fill in the expected status from the requirement, then test **every cell**, denied ones first. Keep it as data and loop over it.

| Endpoint | admin | viewer | anonymous |
|---|---|---|---|
| `POST /items` | 201 | 403 | 401 |
| `GET /items/{id}` | 200 | 200 | 401 |

Also try the same path with other methods, a trailing slash, different case, an older version and method-override headers.

## Object ownership (BOLA / IDOR)

Needs two real users with valid tokens, and an object created by A during the test.

1. With B's valid token: GET, PUT, PATCH, DELETE on A's object: 404 or 403.
2. Re-read as A: unchanged and still there.
3. B's list, search and export do not include it.
4. **Control:** A gets 200. Without it, a wrong id looks like a pass.
5. Repeat for nested ids, ids inside the body, and bulk endpoints.

One account only means **Blocked**, not Passed.

## Property level (BOPLA)

- Write: send `role`, `isAdmin`, `ownerId`, `balance`, `id`, `createdAt`. They are rejected or ignored; confirm by re-reading and by trying the privilege.
- Read: compare the fields each role receives. Strict response schemas catch leaks.

## Order of checks

Pick the documented order, commonly 401, 403, 404, 400, 409, and test it by combining faults: an unauthenticated request with an invalid body should give 401 and reveal nothing about validation.
