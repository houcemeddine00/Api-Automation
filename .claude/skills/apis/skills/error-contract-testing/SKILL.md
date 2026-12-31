---
name: error-contract-testing
description: Use when testing API error responses - 4xx and 5xx bodies, error codes, leaked internals, check order when a request breaks several rules, or whether a rejected write changed anything.
version: 1.0.0
author: custom
license: MIT
---

# Error Contract Testing

A rejected request has three duties: the right status, the agreed body, and no effect. Status-only tests prove one of them.

## Deliverable

Produce these five parts, in this order. Write "none" with a reason if a part is empty.

1. **Error inventory:** endpoint, status, trigger, source (spec section, requirement or code line).
2. **Single-fault cases:** one broken rule per request, everything else valid.
3. **Collision cases:** see below.
4. **Consistency cases:** see below.
5. **Open questions**, numbered Q1, Q2... Each names the cases that wait for it.

## No effect after a rejection

Every rejected write has a "No effect" check, chosen by what the API offers:

| Rejected call | Proof |
|---|---|
| PATCH, PUT, DELETE | GET as an allowed caller, before and after: equal |
| POST, list or search exists | Search by the unique value that was sent: nothing found |
| POST, no list endpoint | Send the valid request with the same unique or single-use value (email, coupon): it succeeds, so nothing was stored or consumed. Needs a value the test can create |
| POST with neither, or a 409 on that same value | Mark the check Blocked and say what access is missing |

If a rejected POST does return an `id`, record the failure and still remove the resource with whatever the API offers.

## Collision cases

A request that breaks two rules shows which check runs first. A wrong order leaks information: a 400 or 409 before the 403 tells an outsider about a resource they may not see.

Take the statuses this endpoint can return, in the documented order, and write one case per neighboring pair. If a status is missing, pair its neighbors: a POST without 404 needs 403 before 400. For 401, 403, 404, 400, 409:

| Pair | Request |
|---|---|
| 401 before 404 | No token, unknown ID |
| 403 before 404 | Role that is never allowed on this endpoint, unknown ID. With ownership rules only, there is no owner to check, so leave it out |
| 403 before 400 | Not allowed, invalid body |
| 404 before 400 | Allowed, unknown ID, invalid body |
| 400 before 409 | Allowed, invalid body that also conflicts |

401 with 403 is not a pair: a caller without a token has no role to refuse, so the plain 401 case covers it.

Leave out a pair the endpoint cannot produce, and say why. If the order is undocumented, still write the pairs, using the rule for undefined behavior.

## Consistency cases

Collect `status`, `code` and body keys for the same fault on every endpoint, then compare:

- The same fault gives the same `code` and the same shape everywhere (one 401 body for the whole API).
- Different faults with one status have different codes, when clients must tell them apart.
- Errors from outside the handlers keep the shape: malformed JSON, unsupported content type, unknown route, wrong method.
- No stack trace, SQL, file path, host name, token or submitted password in any error.

A difference the spec does not forbid is a finding for the owner, not a failed test.

## Undefined behavior

Split the case in two:

- **Active test:** only what is certain. The request is rejected with a 4xx, exposes no data, and has no effect.
- **`test.fixme`:** the exact status or code, with the question number in the title.

A list of accepted statuses, such as `[403, 404]`, hides the open question behind a green test.

## Example

```ts
import { test, expect, type APIRequestContext, type APIResponse } from '@playwright/test';

declare const buyer: APIRequestContext;
declare const outsider: APIRequestContext;
declare function createOrder(): Promise<{ id: string; quantity: number }>;
declare function expectError(response: APIResponse, status: number): Promise<void>;

test('ERR-20 outsider with an invalid body is rejected and changes nothing', async () => {
  const order = await createOrder();

  const response = await outsider.patch(`orders/${order.id}`, { data: { quantity: -1 } });

  expect(response.status()).toBeGreaterThanOrEqual(400);
  expect(response.status()).toBeLessThan(500);
  expect(await response.json()).not.toHaveProperty('quantity');
  const after = await buyer.get(`orders/${order.id}`);
  expect(await after.json()).toEqual(order);
});

test.fixme('ERR-21 [Q1] outsider with an invalid body gets 403, not 400', async () => {
  const order = await createOrder();

  const response = await outsider.patch(`orders/${order.id}`, { data: { quantity: -1 } });

  await expectError(response, 403);
});
```

## Common mistakes

| Mistake | Fix |
|---|---|
| Asserting the full `message` text | Assert `code`; check that `message` is a non-empty string |
| Checking 404 as a caller who may get 403 | Use a caller with full access |
| Non-strict body schema | Strict schema, so a leaked extra field fails |
| Forcing a 500 on a shared environment | Report as Blocked, or stub the dependency locally |
