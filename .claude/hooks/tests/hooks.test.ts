// Each hook as its own process, with the JSON that Claude Code sends. Dangerous commands are only sent as text.
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { describe, test } from 'node:test';
import { bash, edited, type Sandbox, sandboxes } from './helpers';

const setup = sandboxes();

describe('SessionStart', () => {
  test('startup gives the project facts without secret values', async () => {
    const sandbox = setup();
    const { code, context } = await sandbox.run('session-start', { source: 'startup' });
    assert.equal(code, 0);
    for (const fact of ['bun@', 'Playwright 1.', 'test:smoke', 'tests/users/crud.spec.ts: CRUD-01 to CRUD-08', 'DELETE /users/{id}', 'api.fixture.ts', 'Target: local', 'API testing standards']) {
      assert.ok(context.includes(fact), `${fact}\n${context}`);
    }
    assert.ok(!context.includes('Sandbox-Secret-1'));
    assert.ok(context.length < 9_500, `${context.length} characters`);
    assert.ok(sandbox.read('.claude/context/project-context.md').includes('CRUD-01'));
  });

  test('missing variables are reported', async () => {
    const sandbox = setup();
    sandbox.write('.env', '');
    assert.match((await sandbox.run('session-start', { source: 'startup' })).context, /ADMIN_PASSWORD is missing/);
  });
});

describe('UserPromptSubmit', () => {
  test('an API task gets the standards once, then a reminder', async () => {
    const sandbox = setup();
    const first = await sandbox.run('user-prompt-submit', { prompt: 'Write negative API tests for POST /users' });
    assert.match(first.context, /APIRequestContext[\s\S]*AAA/);
    assert.match(first.context, /expectError/);
    const second = await sandbox.run('user-prompt-submit', { prompt: 'Now run the tests' });
    assert.match(second.context, /still apply/);
    assert.ok(second.context.length < first.context.length);
  });

  test('an unrelated prompt adds nothing', async () => {
    const { code, stdout } = await setup().run('user-prompt-submit', { prompt: 'Explain how git rebase works' });
    assert.deepEqual([code, stdout], [0, '']);
  });
});

describe('PreToolUse', () => {
  const decision = async (sandbox: Sandbox, input: Record<string, unknown>) => (await sandbox.run('pre-tool-use', input)).json.hookSpecificOutput?.permissionDecision ?? 'pass';

  test('decisions for commands and files', async () => {
    const sandbox = setup();
    const results = await Promise.all([
      decision(sandbox, bash('curl http://localhost:3000/api/health')),
      decision(sandbox, bash('git reset --hard')),
      decision(sandbox, bash('curl -X DELETE https://api.prod.acme.com/users/1')),
      decision(sandbox, bash('cat .env')),
      decision(sandbox, { tool_name: 'PowerShell', tool_input: { command: 'Get-Content .env' } }),
      decision(sandbox, { tool_name: 'Read', tool_input: { file_path: sandbox.path('.env') } }),
      decision(sandbox, { tool_name: 'Read', tool_input: { file_path: sandbox.path('.env.example') } }),
      decision(sandbox, { tool_name: 'Write', tool_input: { file_path: sandbox.path('tests/users/crud.spec.ts'), content: '' } }),
      decision(sandbox, edited(sandbox, 'src/data/permissions.ts')),
    ]);
    assert.deepEqual(results, ['pass', 'ask', 'deny', 'deny', 'deny', 'deny', 'pass', 'ask', 'pass']);
  });

  test('broken input asks the user instead of passing', async () => {
    const { code, json } = await setup().run('pre-tool-use', 'not json');
    assert.equal(code, 0);
    assert.equal(json.hookSpecificOutput?.permissionDecision, 'ask');
  });

  test('the log has the rule, never the secret', async () => {
    const sandbox = setup();
    await sandbox.run('pre-tool-use', bash('curl -u admin:Sandbox-Secret-1 -X DELETE https://api.prod.acme.com/users/1'));
    assert.match(sandbox.log(), /"status":"deny".*"rule":"production-request"/);
    assert.ok(!sandbox.log().includes('Sandbox-Secret-1'));
  });
});

describe('PostToolUseFailure', () => {
  test('classifies, warns about destructive commands and stops retries', async () => {
    const sandbox = setup();
    const fail = (command: string, error: string) => sandbox.run('post-tool-use-failure', { ...bash(command), error });
    const missing = "Exit code 1\nerror: Cannot find module 'zod'";
    assert.match((await fail('bun run test', missing)).context, /Failure type: dependency[\s\S]*bun install/);
    assert.match((await fail('git reset --hard', 'Exit code 128\nfatal: not a git repository')).context, /do not repeat it without asking/);
    await fail('bun run test', missing);
    assert.match((await fail('bun run test', missing)).context, /failed 3 times/);
  });

  test('exit code 1 without output is an answer, not a failure', async () => {
    assert.equal((await setup().run('post-tool-use-failure', { ...bash('grep x y'), error: 'Exit code 1' })).stdout, '');
  });
});

describe('SubagentStop', () => {
  const good = `| ID | Requirement | Endpoint | Scenario | Expected |
|---|---|---|---|---|
| TC-01 | BR-01 | POST /users | Valid user | 201, body matches the user schema |
| TC-02 | BR-01 | POST /users | Empty name (boundary) | 400, error body, nothing saved |
| TC-03 | BR-02 | GET /users/{id} | Unknown ID | 404, error body |`;
  const stop = (sandbox: Sandbox, agent: string, message: string, more = {}) =>
    sandbox.run('subagent-stop', { agent_type: agent, agent_id: 'a1', stop_hook_active: false, last_assistant_message: message, ...more });

  test('complete test cases are accepted', async () => {
    const { json } = await stop(setup(), 'api-test-case-generator', good);
    assert.equal(json.decision, undefined);
    assert.match(json.systemMessage ?? '', /without a test case: POST \/auth\/login/);
  });

  test('incomplete test cases go back once', async () => {
    const sandbox = setup();
    const poor = '| ID | Endpoint | Expected |\n|---|---|---|\n| TC-01 | POST /users | 201 |\n\nI assume that names are limited to 50 characters.';
    const { json } = await stop(sandbox, 'api-test-case-generator', poor);
    assert.equal(json.decision, 'block');
    for (const part of ['requirement ID', 'No negative scenario', 'No edge case', 'only the status', 'Assumptions without a source']) assert.ok(json.reason?.includes(part), `${part}\n${json.reason}`);
    const again = await stop(sandbox, 'api-test-case-generator', poor, { stop_hook_active: true });
    assert.equal(again.json.decision, undefined);
    assert.match(again.json.systemMessage ?? '', /still has open points/);
  });

  test('files written by the agent are part of its deliverable', async () => {
    const sandbox = setup();
    sandbox.write('docs/cases.md', good);
    await sandbox.run('post-tool-use', { ...edited(sandbox, 'docs/cases.md'), agent_id: 'a1' });
    assert.equal((await stop(sandbox, 'api-test-case-generator', 'The cases are in docs/cases.md.')).json.decision, undefined);
  });

  test('security findings need evidence and an allowed target', async () => {
    const sandbox = setup();
    const { json } = await stop(sandbox, 'api-security-tester', '## High: users can read other accounts\nThis is bad.\n\nTested GET https://api.prod.acme.com/users/2');
    assert.match(json.reason ?? '', /Findings without evidence[\s\S]*Production is outside/);
    const fine = '## High: users can read other accounts\nRequest: GET http://localhost:3000/api/users/2 as viewer. Response: 200 with the data of another user.';
    assert.equal((await stop(sandbox, 'api-security-tester', fine)).json.decision, undefined);
  });

  test('an incomplete review folder is found by the project checker', async () => {
    const sandbox = setup();
    sandbox.write('api-testcase-review/09-final-review-summary.md', 'Coverage: 90% (3/4)');
    await sandbox.run('post-tool-use', { ...edited(sandbox, 'api-testcase-review/09-final-review-summary.md'), agent_id: 'a1' });
    const { json } = await stop(sandbox, 'api-testcase-reviewer', 'Review finished.');
    assert.match(json.reason ?? '', /check-review\.mjs reports errors[\s\S]*missing/);
    assert.match(json.reason ?? '', /90% \(3\/4\)/);
  });

  test('other agents are left alone', async () => {
    assert.equal((await stop(setup(), 'Explore', 'Found it in src/clients.')).stdout, '');
  });
});

describe('logs', () => {
  test('are rotated', async () => {
    const sandbox = setup();
    sandbox.write('.claude/hooks/logs/hooks.jsonl', 'x'.repeat(600 * 1024));
    await sandbox.run('user-prompt-submit', { prompt: 'Hello' });
    assert.ok(statSync(sandbox.path('.claude/hooks/logs/hooks.jsonl')).size < 2_000);
    assert.ok(statSync(sandbox.path('.claude/hooks/logs/hooks.1.jsonl')).size > 500_000);
  });

  test('a hook that breaks reports it and does not block', async () => {
    const { code, stdout, stderr } = await setup().run('stop', '{}');
    assert.deepEqual([code, stdout], [1, '']);
    assert.match(stderr, /Stop hook failed/);
  });
});
