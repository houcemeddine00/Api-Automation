---
name: idempotency-and-retry
description: Use when testing duplicate or repeated API requests - Idempotency-Key, double submit, double charge, client timeout then retry, lost responses, 429 or 503 with Retry-After, or whether PUT and DELETE are safe to repeat.
version: 1.0.0
author: custom
license: MIT
---

# Idempotency and Retry Testing

Repeating a request must not repeat its effect. The response cannot prove this; count the effects.

For races between different requests, use `race-condition-finder`.

## Deliverable

Produce these four parts, in this order:

1. **Effect list:** everything one successful call causes.
2. **Cases** from the table below, each with its source or a question number.
3. **Automation** for the cases that can run; the others are Blocked, with what is missing.
4. **Open questions**, numbered Q1, Q2...

## 1. Effect list

List the record and everything after it: balance, stock, email, webhook, event, audit entry, external provider call. For each one, say how a test can count it. An effect that no test can see is Blocked, not ignored: a single payment row with two provider charges is still a double charge.

## 2. Cases

| Case | Steps | Certain result |
|---|---|---|
| Replay | Same key, same body, twice | Same resource, every effect once. Compare the whole body, not only the `id` |
| Different body | Same key, other amount | Original unchanged, no second effect |
| **Other caller** | User B sends user A's key | B never receives A's resource or data |
| Other endpoint | Same key on a second operation; only if that operation documents the header, otherwise leave the case out | It does not return the first operation's response |
| Failed first call | Invalid body, then valid body, same key | Nothing created by the first call |
| Simultaneous | 5 or more equal requests together | Every effect once |
| Lost response | API finishes, client times out, retry | Original returned, every effect once |
| Not delivered | Request never arrives, retry | Created once |
| Changed since | Create, cancel, replay the key | The cancelled resource is not active again |
| No key | Same body twice, no key | A question, unless documented |
| Key format | Empty, very long, repeated header | No 5xx |
| Key expiry | Replay after the documented lifetime | Blocked without a clock or a short test lifetime |
| PUT, DELETE | Same call twice | Same end state; the second status may differ |
| Throttled | 429 or 503, wait for `Retry-After`, retry with the same key | Every effect once |

`Retry-After` is either seconds or an HTTP date: handle both.

Keep API behavior apart from client behavior. Backoff, retry limits and "no retry after a 400" belong to the client; test them only if the project owns one, against a stub.

## 3. Automation

- **Lost response:** put a local proxy between client and API that forwards the request and drops the answer. A tiny `timeout` can abort before the request arrives, which tests nothing.
- **Simultaneous:** `Promise.all`. At least one call succeeds, all successes return the same resource, and a replay after all calls finish returns it too. Whether the other calls succeed or are rejected is a question, unless documented. If throttling stopped all but one call, no duplicate was tested: report Blocked. Repeat the test (`--repeat-each=20`): one pass does not rule out a race.
- **Late effects:** poll until the expected effect arrives, then check that the count stays the same for a stated period.
- **Isolation:** new key and new business ID per test.

```ts
import { randomUUID } from 'node:crypto';
import { test, expect, type APIRequestContext } from '@playwright/test';

declare const userA: APIRequestContext;
declare const userB: APIRequestContext;

test('IDEM-03 a key of user A does not expose the payment to user B', async () => {
  const headers = { 'Idempotency-Key': randomUUID() };
  const orderA = randomUUID();
  const orderB = randomUUID();
  const created = await userA.post('payments', { headers, data: { orderId: orderA, amount: 100 } });
  expect(created.status()).toBe(201);
  const paymentA = (await created.json()) as { id: string };

  const response = await userB.post('payments', { headers, data: { orderId: orderB, amount: 5 } });

  // Certain whatever the key scope is. The exact status is Q3.
  expect(response.status()).toBeLessThan(500);
  const body = await response.text();
  expect(body).not.toContain(paymentA.id);
  expect(body).not.toContain(orderA);
  const listed = await userA.get('payments', { params: { orderId: orderA } });
  expect(await listed.json()).toEqual([paymentA]);
});

test.fixme('IDEM-04 [Q3] user B can use the same key for an own payment: 201', () => {});
```

## Undefined behavior

Specs rarely say more than "same key returns the original". Split such a case in two:

- **Active test:** the certain result from the table.
- **`test.fixme`:** the exact status, with the question number in the title.

A list of accepted statuses, such as `[200, 201]`, hides the open question behind a green test. Ask at least about: replay status, same key with another body, a duplicate while the first is running, key scope, key lifetime, and whether errors are stored.

## Safety

Duplicate and load-like calls to payment, email or SMS operations need a sandbox provider. Never run them against production.
