// Runs the real type check and ESLint on a copy of the project.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { edited, sandboxes } from './helpers';

const setup = sandboxes();

describe('PostToolUse', () => {
  test('a clean TypeScript change is silent', async () => {
    const sandbox = setup();
    const { code, stdout } = await sandbox.run('post-tool-use', edited(sandbox, 'tests/users/crud.spec.ts'));
    assert.deepEqual([code, stdout], [0, '']);
  });

  test('type, import, unused code and lint problems are reported', async () => {
    const sandbox = setup();
    sandbox.write('src/data/bad.ts', "import { gone } from './gone';\nconst unused = 1;\nexport const n: number = 'text';\nexport async function f() {\n  Promise.resolve(gone);\n}\n");
    const { json } = await sandbox.run('post-tool-use', edited(sandbox, 'src/data/bad.ts'));
    assert.equal(json.decision, 'block');
    for (const part of ['[missing import] TS2307', '[unused code] TS6133', '[type] TS2322', 'no-floating-promises']) assert.ok(json.reason?.includes(part), `${part}\n${json.reason}`);
  });

  test('a spec that breaks project rules is reported', async () => {
    const sandbox = setup();
    sandbox.write(
      'tests/users/new.spec.ts',
      "import { expect, test } from '../../src/fixtures/api.fixture';\n\ntest.describe('x', { tag: '@regression' }, () => {\n  test('CRUD-01 x', async ({ usersClient }) => {\n    const response = await usersClient.admin.getById('1');\n    expect(await response.json()).toEqual({});\n  });\n});\n",
    );
    const { json } = await sandbox.run('post-tool-use', edited(sandbox, 'tests/users/new.spec.ts'));
    assert.match(json.reason ?? '', /no assertion on the response status/);
    assert.match(json.reason ?? '', /already used in tests\/users\/crud\.spec\.ts/);
  });

  test('other files are not checked', async () => {
    const sandbox = setup();
    assert.equal((await sandbox.run('post-tool-use', edited(sandbox, 'README.md'))).stdout, '');
  });
});
