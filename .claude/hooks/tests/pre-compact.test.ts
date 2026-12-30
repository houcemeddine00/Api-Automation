// Progress is saved before compaction and given back after it.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { bash, passed, sandboxes } from './helpers';

const setup = sandboxes();

describe('PreCompact', () => {
  test('saves the progress without secrets, and SessionStart brings it back', async () => {
    const sandbox = setup();
    await sandbox.run('user-prompt-submit', { prompt: 'Add API tests for BR-07, password: Sandbox-Secret-1' });
    sandbox.change('tests/users/crud.spec.ts');
    await sandbox.run('post-tool-use', { ...bash('bun run test'), tool_response: passed, duration_ms: 10 });
    await sandbox.run('pre-tool-use', bash('git reset --hard'));
    sandbox.write('transcript.jsonl', `${JSON.stringify({ type: 'assistant', message: { content: [{ type: 'text', text: 'Next: cover the 409 case.' }] } })}\n`);

    const { code, stdout } = await sandbox.run('pre-compact', { trigger: 'auto', transcript_path: sandbox.path('transcript.jsonl') });
    assert.equal(code, 0);
    assert.match(stdout, /architectural decisions[\s\S]*next actions/);

    const state = sandbox.read('.claude/context/execution-state.md');
    for (const fact of ['BR-07', 'tests/users/crud.spec.ts', 'CRUD-01 to CRUD-08', 'POST /users', '43 passed', 'ask:git-reset', 'Next: cover the 409 case.']) {
      assert.ok(state.includes(fact), `${fact}\n${state}`);
    }
    assert.ok(!state.includes('Sandbox-Secret-1'));

    sandbox.write('.claude/context/execution-state.md', state.replace('<!-- notes -->', '<!-- notes -->\nDecision: keep one client per resource.'));
    await sandbox.run('pre-compact', { trigger: 'manual' });
    assert.match((await sandbox.run('session-start', { source: 'compact' })).context, /BR-07[\s\S]*Decision: keep one client/);

    // Another session in the same folder compacts too. Both keep their progress.
    await sandbox.run('pre-compact', { trigger: 'auto', session_id: 'second-session' });
    assert.match(sandbox.read('.claude/context/execution-state.md'), /Session: second-session/);
    assert.match((await sandbox.run('session-start', { source: 'resume' })).context, /BR-07[\s\S]*Decision: keep one client/);

    const other = await sandbox.run('session-start', { source: 'startup', session_id: 'another-session' });
    assert.ok(!other.context.includes('BR-07'));
    assert.match(other.context, /earlier session/);
  });
});
