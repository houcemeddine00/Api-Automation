# API testing standards

`CLAUDE.md` describes the architecture. These are the rules for new and changed tests.

- **Scope:** TypeScript only. Requests go through a client in `src/clients/`, which wraps Playwright's `APIRequestContext`. A direct `request` call is neither logged nor cleaned up.
- **Structure:** arrange, act, assert, with a blank line between them. One behavior per test. Similar inputs with the same expected result become one data-driven loop.
- **Independence:** every test creates its own data with `createUser()` or `buildUser()`. No shared `let`, no serial mode, no fixed waits.
- **Assertions:** first the status, then the body with a strict schema from `src/responses/`. Errors use `expectError(response, status)`. After a write, read the data back; after a rejected write, prove that nothing changed.
- **Scenarios per endpoint:** success, each role, no token, invalid token, missing and invalid fields, boundaries, unknown ID, duplicates, and the order of checks (401, 403, 404, 400, 409).
- **Traceability:** each test title starts with a unique ID. Test case documents name the requirement ID and the source of every expected result. Where the sources are silent, write `NEEDS CLARIFICATION` and ask.
- **Results:** a test passed only if this session's output shows it. Report failed, skipped and blocked tests by ID, and give coverage as a fraction of a named list.
