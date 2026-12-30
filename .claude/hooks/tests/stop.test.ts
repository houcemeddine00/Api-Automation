// The Stop hook blocks work without evidence, and never forever.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { bash, edited, passed, sandboxes } from './helpers';

const setup = sandboxes();

describe('Stop', () => {
  test('nothing changed: no check, no delay', async () => {
    assert.equal((await setup().run('stop', { stop_hook_active: false, last_assistant_message: 'Rebase moves commits.' })).stdout, '');
  });

  test('a changed spec without a test run is blocked, at most twice', async () => {
    const sandbox = setup();
    await sandbox.run('user-prompt-submit', { prompt: 'Add an API test' });
    await sandbox.run('post-tool-use', edited(sandbox, 'tests/users/crud.spec.ts'));
    const stop = () => sandbox.run('stop', { stop_hook_active: true, last_assistant_message: 'Done. All tests pass.' });
    const first = await stop();
    assert.equal(first.json.decision, 'block');
    assert.match(first.json.reason ?? '', /No API tests ran after the last change/);
    assert.match(first.json.reason ?? '', /no passing test run was seen/);
    assert.equal((await stop()).json.decision, 'block');
    const third = await stop();
    assert.equal(third.json.decision, undefined);
    assert.match(third.json.systemMessage ?? '', /open points/);
  });

  test('a changed spec with a passing run is accepted', async () => {
    const sandbox = setup();
    sandbox.change('tests/users/crud.spec.ts');
    await sandbox.run('post-tool-use', { ...bash('bun run test'), tool_response: passed, duration_ms: 10 });
    assert.equal((await sandbox.run('stop', { last_assistant_message: 'All 43 tests pass.' })).stdout, '');
    assert.match(sandbox.log(), /"status":"verified"/);
  });
});
