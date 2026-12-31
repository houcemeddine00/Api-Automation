---
name: permission-matrix
description: Use when testing which roles may call which API endpoints - role based access, ownership rules, 401 vs 403 vs 404, a new role or endpoint, or tests that hardcode an expected status per role.
version: 1.0.0
author: custom
license: MIT
---

# Permission Matrix

One table holds the expected result for every role on every endpoint. Tests read it and never repeat it, so a rule changes in one place and a missing rule is visible.

For attacks on the login or token itself, use `auth-bypass-tester`.

## Deliverable

Produce these five parts, in this order:

1. **Matrix**, with a source for every row.
2. **Typed data**, where a missing cell does not compile.
3. **Data-driven spec** with a completeness test.
4. **Bypass cases.**
5. **Open questions**, numbered Q1, Q2...

## 1. Matrix

One row per method, path and condition that changes the answer: owner or not, resource status, tenant. One column per role, plus anonymous.

| Endpoint | Condition | admin | manager | employee | anonymous | Source |
|---|---|---|---|---|---|---|
| DELETE /reports/{id} | any | 204 | 403 | 403 | 401 | BRD 4.2 |
| POST /reports/{id}/approve | own report | Q2 | 403 | 403 | 401 | BRD 4.5; admin not stated |

Each cell holds exactly one of:

- **A status**, stated by the source in that row.
- **`n/a`** with a reason, when the combination cannot exist.
- **A question number**, when the source is silent. Add `deny` or `allow` if that part is certain and only the status is open: `deny, Q1`.

A list of roles is complete only if the source says so: "only managers approve", or a general rule that everything not granted is denied. Then every unlisted role is denied. Otherwise every unlisted role is a question, employee as much as admin.

A cell you worked out from habit ("admin can surely do it") is a question number.

## 2 and 3. Data and spec

`Record<Role, Cell>` makes a forgotten role a compile error. Do not use `Partial` or a silent `continue`: both hide a missing rule.

```ts
import { test, expect, type APIResponse } from '@playwright/test';

const roles = ['admin', 'manager', 'employee', 'anonymous'] as const;
type Role = (typeof roles)[number];
type Cell =
  | number
  | { question: string; certain?: 'allow' | 'deny' }
  | { notApplicable: string };
interface Rule {
  endpoint: string;
  condition: string;
  source: string;
  expected: Record<Role, Cell>;
}

const rules: Rule[] = [
  {
    endpoint: 'DELETE /reports/{id}', condition: 'any', source: 'BRD 4.2',
    expected: { admin: 204, manager: 403, employee: 403, anonymous: 401 },
  },
  {
    endpoint: 'POST /reports/{id}/approve', condition: 'own report', source: 'BRD 4.5',
    expected: { admin: { question: 'Q2' }, manager: 403, employee: 403, anonymous: 401 },
  },
];

// From the OpenAPI file or the client list, never from `rules` itself.
declare const documentedEndpoints: string[];
declare function arrange(rule: Rule, role: Role): Promise<{ id: string }>;
declare function send(rule: Rule, role: Role, id: string): Promise<APIResponse>;
declare function readAsAdmin(id: string): Promise<unknown>;

test('PERM-00 every documented endpoint has a rule', () => {
  const covered = [...new Set(rules.map((rule) => rule.endpoint))];

  expect(covered.sort()).toEqual([...documentedEndpoints].sort());
});

for (const rule of rules) {
  for (const role of roles) {
    const cell = rule.expected[role];
    const title = `${rule.endpoint} (${rule.condition}) as ${role}`;
    if (typeof cell === 'object' && 'notApplicable' in cell) continue; // reason is in the data
    if (typeof cell === 'object') test.fixme(`${title}: exact status [${cell.question}]`, () => {});
    const outcome = typeof cell === 'number' ? (cell < 400 ? 'allow' : 'deny') : cell.certain;
    if (!outcome) continue; // fully open: only the fixme above

    test(`${title}: ${typeof cell === 'number' ? cell : outcome}`, async () => {
      const { id } = await arrange(rule, role);
      const before = await readAsAdmin(id);

      const response = await send(rule, role, id);

      if (typeof cell === 'number') expect(response.status()).toBe(cell);
      if (outcome === 'allow') {
        expect(response.ok()).toBe(true); // then read the effect back, per endpoint
        return;
      }
      expect(response.status()).toBeGreaterThanOrEqual(400);
      expect(response.status()).toBeLessThan(500);
      expect(await readAsAdmin(id)).toEqual(before);
    });
  }
}
```

Titles need unique IDs in projects that use them: store the ID in the rule.

- **Denied:** status, no data of the resource in the body, resource unchanged.
- **Allowed:** status and the effect, read back. Without the allowed cell, a denial may only prove that the request was broken.
- **Lists:** 200 proves nothing. Create one own and one foreign record, then check which IDs are returned, on every page.

## 4. Bypass cases

The matrix tests the front door. For each rule, test the other ways to the same effect. These are cases in the deliverable, not suggestions.

| Way around | Request |
|---|---|
| Body field | POST or PATCH with `role`, `ownerId`, `tenantId` or `status` set by a caller who may not set it |
| Neighbor endpoint | The denied data through a list, search, export, nested or bulk endpoint |
| Existence leak | The denial for a foreign ID against the answer for an unknown ID: same status and body if existence is secret |
| State change | The owner's right after the status changes, for example PATCH after approval |
| Old rights | A token issued before the role was removed; expected result is usually a question |

## Undefined behavior

A question cell becomes `test.fixme` with the question number. With `certain` set, it also gets an active test for the certain part. For `deny` that is: 4xx, no data, no change. A list of accepted statuses, such as `[403, 404]`, hides the open question behind a green test.

## Common mistakes

| Mistake | Fix |
|---|---|
| Expected statuses written in the spec file | Read them from the matrix |
| "Foreign" record owned by the admin | Use a second user with the same role as the caller |
| One user per role | Ownership needs two; without a second account the case is Blocked, not Passed |
| Changing the matrix to match the API | The matrix follows the requirement; a mismatch is a defect or a question |
