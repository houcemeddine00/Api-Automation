# Regression testing

## Choosing what to run

1. **Changed** endpoints, and anything sharing the changed code (validator, middleware, serializer, model). A change in auth middleware means every endpoint.
2. **Business-critical flows**, always.
3. **Past defects**, always: each fixed bug has a test.
4. **Consumers** of changed responses: see the breaking-change table in `contract-testing.md`.
5. Everything else, before a release or nightly.

If the full suite takes a few minutes, run it all and skip the selection.

## A regression test for a bug

1. Reproduce the bug with a test that **fails on the unfixed version**. A test never seen failing proves nothing.
2. Assert the correct behavior, not just "no 500".
3. Put the ticket id in the title or a tag.
4. Cover the siblings: the same mistake is often in the next endpoint.

## Critical flows

Test the whole chain through the API, passing real output from step to step, and check the state after each one: register, log in, create, pay, refund. Add the main interruptions: payment fails, session expires, user retries.

## Comparing two versions

Send the same requests to both. Ignore volatile fields (ids, timestamps); compare status, body structure, values, headers and order. Every difference is either intended, with a link to the change, or a regression.

## Results

- New failure: classify it (see `../SKILL.md`, section 5) before calling it a regression. Did it pass on the previous version?
- A failure that disappears on retry is **flaky**, not passed. Report it separately and use `skills/flaky-test-doctor`.
- Changing an expected value needs a requirement behind it, not only a red test.
