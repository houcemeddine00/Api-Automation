// What the Stop hook finds, and what it leaves alone.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { bash, sandboxes } from './helpers';

const setup = sandboxes();

describe('Stop: findings', () => {
  test('a failed run must be fixed or reported', async () => {
    const sandbox = setup();
    const error = 'Exit code 1\n  1 failed\n    tests/users/crud.spec.ts:10:3 › Users CRUD › CRUD-01 create ───\n  42 passed (3s)';
    sandbox.change('tests/users/crud.spec.ts');
    await sandbox.run('post-tool-use-failure', { ...bash('bun run test'), error, duration_ms: 10 });
    assert.match((await sandbox.run('stop', { last_assistant_message: 'The change is complete.' })).json.reason ?? '', /1 failed[\s\S]*CRUD-01/);
    assert.equal((await sandbox.run('stop', { last_assistant_message: 'CRUD-01 still fails: the API returns 500.' })).json.decision, undefined);
  });

  test('type errors are blocked', async () => {
    const sandbox = setup();
    sandbox.write('src/data/bad.ts', "export const n: number = 'text';\n");
    sandbox.change('src/data/bad.ts');
    assert.match((await sandbox.run('stop', { last_assistant_message: 'Tests not run.' })).json.reason ?? '', /Type check fails[\s\S]*TS2322/);
  });

  test('test case documents need IDs and requirements', async () => {
    const sandbox = setup();
    sandbox.write('docs/cases.md', '| ID | Requirement | Expected |\n|---|---|---|\n| TC-01 | BR-01 | 200 |\n| TC-01 | - | 404 |\n');
    sandbox.change('docs/cases.md');
    const { reason = '' } = (await sandbox.run('stop', { last_assistant_message: 'Wrote the cases.' })).json;
    assert.match(reason, /Duplicate test case IDs: TC-01/);
    assert.match(reason, /without a requirement ID: TC-01/);
  });

  test('running background work is not blocked', async () => {
    const sandbox = setup();
    sandbox.change('tests/users/crud.spec.ts');
    const background_tasks = [{ id: '1', type: 'shell', status: 'running' }];
    assert.equal((await sandbox.run('stop', { background_tasks, last_assistant_message: 'Waiting.' })).stdout, '');
  });
});
