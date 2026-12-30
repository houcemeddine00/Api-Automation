import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import type TS from 'typescript';
import type { Verdict } from './command-validator';
import { findCredentialLiterals, findSecrets, isEnvFile } from './security-checks';

export interface Finding {
  /** `error` breaks a project rule. `warning` needs a look. */
  level: 'error' | 'warning';
  line: number;
  message: string;
}

const CONFIG = /^(package\.json|bun\.lock|bunfig\.toml|tsconfig\.json|eslint\.config\.\w+|playwright\.config\.ts|\.gitignore|\.claude\/settings(\.local)?\.json)$/;
const DOCUMENT = /^(README|CLAUDE|AGENTS|CONTRIBUTING)\.md$|^docs\/|^\.claude\/.*\.md$|(brd|srs|requirement|openapi|swagger|postman)[^/]*\.(md|ya?ml|json|docx|pdf|xlsx)$/i;

/** Why a file deserves care before it is deleted or replaced. Paths are relative to the project. */
export function protectedReason(path: string): string | undefined {
  const rel = path.replaceAll('\\', '/').replace(/^\.\//, '');
  if (isEnvFile(rel)) return 'env file';
  if (CONFIG.test(rel)) return 'configuration';
  if (/^(playwright-report|test-results|(api-)?test-?case-review(-\d+)?)(\/|$)/.test(rel)) return 'test report';
  // Written by the hooks themselves.
  if (/^\.claude\/(hooks\/logs|context\/(execution-state|project-context)\.md$)/.test(rel)) return undefined;
  if (DOCUMENT.test(rel)) return 'documentation';
  if (/^tests(\/|$)|\.spec\.ts$/.test(rel)) return 'test suite';
  if (/^(src|mock-api|\.claude)(\/|$)/.test(rel)) return 'project code';
  return undefined;
}

const countTests = (code: string) => (code.match(/\btest(\.(only|skip|fixme|fail))?\(/g) ?? []).length;
const ask = (rule: string, reason: string): Verdict => ({ decision: 'ask', rule, reason });

/** Checks a Write or Edit before it happens. `path` is relative to the project. */
export function validateFileChange(root: string, path: string, tool: string, input: Record<string, unknown>): Verdict | undefined {
  const rel = path.replaceAll('\\', '/');
  const str = (key: string) => (typeof input[key] === 'string' ? input[key] : '');
  const added = tool === 'Write' ? str('content') : str('new_string');
  const full = join(root, rel);
  const current = existsSync(full) && statSync(full).isFile() ? readFileSync(full, 'utf8') : '';
  const removed = tool === 'Write' ? current : str('old_string');

  if (isEnvFile(rel)) return ask('env-change', `${rel} holds credentials and local settings.`);

  const secrets = findSecrets(added).filter((kind) => !findSecrets(removed).includes(kind));
  if (secrets.length > 0) {
    return {
      decision: 'deny',
      rule: 'hardcoded-credential',
      reason: `The new content contains a ${secrets.join(' and a ')}. Keep it in .env, declare its name in .env.example, and read it through src/config/env.ts.`,
    };
  }
  if (/^(tests|src)\/.*\.ts$/.test(rel) && findCredentialLiterals(added).length > findCredentialLiterals(removed).length) {
    return ask('hardcoded-credential', 'The new content assigns a literal that looks like a real password or token. Use env.credentials or buildUser().');
  }

  if (rel.endsWith('.spec.ts') && countTests(added) < countTests(removed)) {
    return ask('test-removal', `This removes ${countTests(removed) - countTests(added)} existing test(s) from ${rel}.`);
  }
  if (tool === 'Write' && current.length > 400 && added.length < current.length / 2 && protectedReason(rel)) {
    return ask('content-loss', `This replaces ${rel} (${protectedReason(rel)}) with less than half of its content.`);
  }

  const introduces = (pattern: RegExp) => pattern.test(added) && !pattern.test(removed);
  if (rel === 'playwright.config.ts' && introduces(/trace\s*:\s*['"](on|retain|first)/)) return ask('unsafe-config', 'Playwright traces store tokens and passwords unmasked. This project keeps them off.');
  if (rel === 'tsconfig.json' && introduces(/"(strict|noUnusedLocals|noUnusedParameters)"\s*:\s*false/)) return ask('unsafe-config', 'This weakens the type checks.');
  if (rel.startsWith('eslint.config') && removed.includes('no-restricted-imports') && !added.includes('no-restricted-imports')) return ask('unsafe-config', 'This removes the rule that keeps mock-api out of the tests.');
  if (/^\.claude\/settings(\.local)?\.json$/.test(rel) && (introduces(/"disableAllHooks"\s*:\s*true/) || (removed.includes('.claude/hooks/pre-tool-use.ts') && !added.includes('.claude/hooks/pre-tool-use.ts')))) {
    return ask('unsafe-config', 'This turns off the safety hooks.');
  }
  return undefined;
}

/** Finds a file of a dependency the way Node does: in this folder or in a parent. */
export function findModule(root: string, path: string): string | undefined {
  for (let folder = root; ; folder = dirname(folder)) {
    const file = join(folder, 'node_modules', path);
    if (existsSync(file)) return file;
    if (dirname(folder) === folder) return undefined;
  }
}

/** Relative paths of the files in a folder that match, without dependencies and generated files. */
export function listFiles(root: string, folder: string, pattern: RegExp): string[] {
  const start = join(root, folder);
  if (!existsSync(start)) return [];
  return readdirSync(start, { withFileTypes: true }).flatMap((entry) => {
    if (/^(node_modules|\.git|playwright-report|test-results|logs|dist|build|coverage)$/.test(entry.name)) return [];
    const path = relative(root, join(start, entry.name)).replaceAll('\\', '/');
    if (entry.isDirectory()) return listFiles(root, path, pattern);
    return pattern.test(path) ? [path] : [];
  });
}

const TEST_ID = /['"`]([A-Z]{2,}-\d{2,})\b/g;

export const testIds = (code: string) => [...code.matchAll(TEST_ID)].map(([, id = '']) => id);

function lineFinder(code: string) {
  return (index: number) => code.slice(0, index).split('\n').length;
}

function everyMatch(code: string, pattern: RegExp, level: Finding['level'], message: string): Finding[] {
  const lineOf = lineFinder(code);
  return [...code.matchAll(pattern)].map((match) => ({ level, line: lineOf(match.index), message }));
}

/** Checks a spec with the TypeScript parser. Without TypeScript, only the text checks run. */
async function reviewSpec(root: string, rel: string, code: string): Promise<Finding[]> {
  const findings = [
    ...everyMatch(code, /from\s+['"]@playwright\/test['"]/g, 'error', "Import test and expect from src/fixtures/api.fixture.ts, not from '@playwright/test'."),
    ...everyMatch(code, /\bwaitForTimeout\(|\bsetTimeout\(|\bBun\.sleep\(/g, 'error', 'Arbitrary wait. Use expect.poll() or expect(...).toPass() on a condition.'),
    ...everyMatch(code, /\b(test|describe)\.only\(/g, 'error', 'Remove .only: it hides all other tests.'),
    ...everyMatch(code, /\bz\.(strictObject|object)\(|^\s*(export\s+)?interface\s/gm, 'warning', 'Schemas and interfaces live in src/responses/ and src/requests/. Specs reuse them.'),
    ...everyMatch(code, /['"`]https?:\/\//g, 'warning', 'Hardcoded URL. The base URL comes from .env, and clients use relative paths.'),
    ...everyMatch(code, /mode:\s*['"]serial['"]|describe\.serial\(/g, 'warning', 'Serial tests depend on each other. Each test must create its own data.'),
    ...everyMatch(code, /\brequest\.(get|post|put|patch|delete|fetch|head)\(/g, 'warning', 'Direct request: it is not logged and its users are not cleaned up. Use a client from src/clients/.'),
  ];
  if (/\btest\(/.test(code) && !code.includes('@regression')) findings.push({ level: 'warning', line: 1, message: 'Tag the describe block with @regression.' });

  const ids = testIds(code);
  for (const id of new Set(ids.filter((id, index) => ids.indexOf(id) !== index))) findings.push({ level: 'error', line: 1, message: `Test ID ${id} is used twice in this file.` });
  for (const other of listFiles(root, 'tests', /\.spec\.ts$/)) {
    if (other === rel) continue;
    const shared = testIds(readFileSync(join(root, other), 'utf8')).filter((id) => ids.includes(id));
    if (shared.length > 0) findings.push({ level: 'error', line: 1, message: `Test ID ${[...new Set(shared)].join(', ')} is already used in ${other}.` });
  }

  let ts: typeof TS;
  try {
    ts = (await import('typescript')).default;
  } catch {
    return findings;
  }
  const source = ts.createSourceFile(rel, code, ts.ScriptTarget.Latest, true);
  const bodies = new Map<string, string>();
  const at = (node: TS.Node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1;

  const checkTest = (call: TS.CallExpression) => {
    const [title] = call.arguments;
    const callback = call.arguments.at(-1);
    if (!title || !callback || !(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))) return;
    const name = ts.isStringLiteralLike(title) ? title.text : title.getText();
    const body = callback.body.getText();
    const add = (level: Finding['level'], message: string) => findings.push({ level, line: at(call), message: `"${name.slice(0, 60)}": ${message}` });

    if (ts.isStringLiteralLike(title) && !/^[A-Z]{2,}-\d+ /.test(name)) add('warning', 'start the title with a unique ID, such as CRUD-09.');
    // A helper such as expectError() checks both the status and the body.
    const helper = /\bexpect[A-Z]\w*\(/.test(body);
    const status = helper || /\bexpect(\.soft|\.poll)?\([^;]*\.(status|ok)\(\)|toBeOK\(/.test(body);
    if (!status) add('error', 'no assertion on the response status.');
    const noContent = /\b204\b/.test(body) && !/\b20[01]\b/.test(body);
    if (!helper && !noContent && !/\.(parse|json|text|body)\(/.test(body)) add('warning', 'the response body is never checked. Parse it with a schema from src/responses/.');
    const normalized = body.replace(/\s+/g, ' ');
    const twin = bodies.get(normalized);
    if (twin && normalized.length > 80) add('warning', `same body as "${twin.slice(0, 60)}". Loop over the data instead.`);
    bodies.set(normalized, name);
  };

  const visit = (node: TS.Node) => {
    if (ts.isCallExpression(node) && /^test(\.(only|skip|fixme|fail))?$/.test(node.expression.getText())) checkTest(node);
    if (ts.isVariableDeclarationList(node) && (node.flags & ts.NodeFlags.Let) !== 0 && node.parent.kind === ts.SyntaxKind.VariableStatement) {
      const block = node.parent.parent;
      const owner = ts.isBlock(block) ? block.parent.parent : undefined;
      if (ts.isSourceFile(block) || (owner && ts.isCallExpression(owner) && owner.expression.getText().startsWith('test.describe'))) {
        findings.push({ level: 'warning', line: at(node), message: 'Variable shared between tests. Tests run in parallel, so create the data inside each test.' });
      }
    }
    if (ts.isCatchClause(node) && !/\b(throw|expect\w*)\b/.test(node.block.getText())) {
      findings.push({ level: 'warning', line: at(node), message: 'This catch hides a failure. Let the test fail, or assert on the error.' });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return findings;
}

const METHOD_OF: [name: RegExp, methods: string[]][] = [
  [/^(create|add|login|register)/i, ['POST']],
  [/^(get|list|find|search|fetch)/i, ['GET', 'POST']],
  [/^(update|patch|replace|edit)/i, ['PATCH', 'PUT']],
  [/^(delete|remove)/i, ['DELETE']],
];

/** Requests made by a client class: `create(...) { return this.send('POST', 'users', ...) }`. */
export function clientRequests(code: string): { name: string; method: string; path: string; index: number }[] {
  const pattern = /^ {2}(?:async )?(\w+)\([^{]*\{\s*(?:return |const \w+ = )?(?:await )?this\.send\(\s*['"](\w+)['"],\s*(['"`])(.*?)\3/gm;
  return [...code.matchAll(pattern)].map((match) => ({ name: match[1] ?? '', method: match[2] ?? '', path: match[4] ?? '', index: match.index }));
}

function reviewClient(code: string): Finding[] {
  const lineOf = lineFinder(code);
  const findings = everyMatch(code, /\bexpect(\.soft)?\(/g, 'error', 'Clients return the raw APIResponse and never assert.');
  for (const { name, method, path, index } of clientRequests(code)) {
    const line = lineOf(index);
    if (path.startsWith('/')) findings.push({ level: 'error', line, message: `Remove the leading "/" of "${path}": it would replace the /api part of the base URL.` });
    const expected = METHOD_OF.find(([pattern]) => pattern.test(name))?.[1];
    if (expected && !expected.includes(method)) findings.push({ level: 'warning', line, message: `${name}() sends ${method}. Expected ${expected.join(' or ')}.` });
  }
  return findings;
}

/** Project rules that neither TypeScript nor ESLint knows. */
export async function reviewSource(root: string, rel: string, code: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  if (/^(tests|src)\//.test(rel)) {
    for (const line of findCredentialLiterals(code)) findings.push({ level: 'error', line, message: 'Looks like a hardcoded credential. Use env.credentials or buildUser().' });
  }
  if (rel.endsWith('.spec.ts')) findings.push(...(await reviewSpec(root, rel, code)));
  else if (/^src\/clients\//.test(rel)) findings.push(...reviewClient(code));
  else if (/^src\/responses\//.test(rel)) findings.push(...everyMatch(code, /\bz\.object\(/g, 'warning', 'Use z.strictObject, so that an unexpected field such as password fails the test.'));
  return findings;
}
