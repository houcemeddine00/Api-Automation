# GraphQL testing

No QASkills entry covers this with real content (their GraphQL skills are empty templates), so this file is the primary source.

## Differences from REST

- One endpoint, and errors often arrive with HTTP 200. **Always assert on `errors`**, not only on the status.
- `data` and `errors` can both be present. A failing nullable field becomes `null` with an entry in `errors`; a failing non-null field nulls its nearest nullable parent.
- With `application/graphql-response+json`, a request that fails before execution gets a 4xx; with legacy `application/json` it is usually 200. Check which one the server uses.

## Functional checks

- Each query and mutation: required arguments, variables versus inline values, aliases, fragments, `@include` / `@skip`.
- Wrong variable type, unknown field, missing required variable: a validation error and no resolver executed.
- Mutations: read the state back. Several mutations in one request run in order; an earlier one is not rolled back when a later one fails unless documented.
- Connections: `first`, `after`, `last`, `before`, `pageInfo`, and an invalid cursor.
- Subscriptions: authorization at connect and per event, delivery, unsubscribe, reconnect.

## Authorization: test per field and per path

The same object is reachable by several routes. If `user(id)` is protected, also try `order { customer { ... } }`, `node(id:)`, list fields and mutation return values. Check restricted fields on objects the caller may otherwise read.

## Security and resource limits

| Risk | Check |
|---|---|
| Introspection | Disabled in production if that is the policy; also check "did you mean" suggestions leaking names |
| Depth | Nested cyclic query (`user{friends{friends{...}}}`) is rejected beyond the limit |
| Complexity | Large `first` values and wide selections are bounded |
| Batching and aliases | 100 aliased `login` mutations in one request must not bypass rate limiting |
| Injection | Variables reaching SQL, NoSQL or shell calls |
| CSRF | Mutations over GET or with a simple content type are refused |
| Errors | No stack trace in `extensions` |

Run depth, complexity and batching checks only where active security testing is authorized.

## Performance

Look for N+1 queries: request a list with a nested field at sizes 1, 10 and 50 and compare the query counts. See `skills/n-plus-one-query-detector`.

## Schema compatibility

Breaking: removing or renaming a field, type or enum value; making an argument required; making an output field nullable; changing a type. Usually safe: adding an optional argument or a field. Adding an enum value or union member can break clients that match exhaustively.
