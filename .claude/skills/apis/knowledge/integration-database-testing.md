# Integration and database testing

Only on a test database. Use a read-only account for checks when possible.

## API to database

| Check | How |
|---|---|
| Persistence | Write through the API, read the row; compare value, type, precision, time zone |
| Read path | Insert a known row, read it through the API; compare every field |
| Defaults and generated values | Id, timestamps, status |
| Update | `updated_at` moves, `created_at` does not, other columns untouched |
| Delete | Hard or soft as specified; soft-deleted rows absent from every endpoint |
| Secrets | Passwords stored hashed, never plain |
| Constraints | Unique, foreign key and check rules hold in the database, not only in the API |

A matching API response alone can come from a cache. Where direct access is not available, re-read through a different endpoint or session and say that the database itself was not checked.

## Transactions

Make the second step of a multi-step operation fail (invalid line item, stub returning an error) and check that the first step was rolled back: no order without lines, no charge without an order. Then retry and check for duplicates.

## Eventual consistency

Poll until the condition holds or a deadline passes, and report how long it took. Test what a client sees during the gap, and whether the maximum delay is specified.

```typescript
await expect.poll(async () => (await client.get(id)).status(), { timeout: 10_000 }).toBe(200);
```

## Across services

- Prefer real dependencies in containers for things you own (database, broker, cache); stub third parties at the network boundary.
- For each dependency: success, 4xx, 5xx, timeout, malformed reply. Check retries, fallback and the error the client receives.
- A timeout does not mean the work was not done: check for double processing on retry.
- Follow one correlation id through the logs to prove the path.
- Keep some tests against the real sandbox, since stubs drift from the real service.
