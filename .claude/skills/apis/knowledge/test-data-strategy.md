# Test data strategy

| Source | Use for | Watch out for |
|---|---|---|
| Created through the API in the test | Default choice | Needs cleanup |
| Builder or factory with overrides | Request bodies | Valid by default; the test shows only the field that matters |
| Seeded reference data | Roles, countries, plans | Treat as read-only |
| Direct database insert | States the API cannot produce | Bypasses business rules |
| Copied production data | Avoid | Personal data: only properly anonymized and approved |

## Rules

- **Unique:** add a UUID or worker id. Timestamps alone collide in parallel runs.
- **Reproducible:** if data is random, log the seed.
- **Visible intent:** `buildUser({ email: 'bad' })` shows what is being tested.
- **Recognizable:** a common prefix, so leftovers can be found and removed.
- **Safe:** reserved domains (`example.com`, `.test`), the provider's own test card numbers, and no real people.
- **Missing versus null:** the builder must be able to do both.

## Cleanup

Register an item for deletion as soon as it is created, so a failed assertion does not leave it behind. Also cover records created by requests that *should* have been refused. Delete in reverse dependency order, treat 404 as already clean, and report other cleanup failures.

## Credentials

From environment variables or a secret store, failing with a clear message when absent. `.env` is ignored by Git, and `.env.example` holds only names and dummy values. One account per role, plus a second user of the same role for ownership tests. Never write tokens to logs, reports, traces or snapshots.
