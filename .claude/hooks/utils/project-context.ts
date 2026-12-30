import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { clientRequests, findModule, listFiles, testIds } from './file-validator';
import { stateFile } from './logging';
import { apiTarget, readEnvFile } from './security-checks';

export const contextFile = (root: string, name: string) => join(root, '.claude', 'context', name);

export function readContext(root: string, name: string): string {
  const path = contextFile(root, name);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
}

/** Writes only when the content changed, so files keep their date. */
export function writeContext(root: string, name: string, content: string): void {
  if (readContext(root, name) === content) return;
  mkdirSync(join(root, '.claude', 'context'), { recursive: true });
  writeFileSync(contextFile(root, name), content);
}

/** The saved progress of one session: the shared file, unless another session has replaced it. */
export function readState(root: string, session: string): string {
  const shared = readContext(root, 'execution-state.md');
  if (shared.includes(`Session: ${session}.`)) return shared;
  const copy = stateFile(root, session);
  return existsSync(copy) ? readFileSync(copy, 'utf8') : '';
}

export function writeState(root: string, session: string, content: string): void {
  // Keep the notes that Claude added to the shared file for the session that owns it.
  const shared = readContext(root, 'execution-state.md');
  const owner = /Session: ([\w-]+)\./.exec(shared)?.[1];
  if (owner && owner !== session) writeFileSync(stateFile(root, owner), shared);
  writeContext(root, 'execution-state.md', content);
}

export interface Endpoint {
  method: string;
  /** Such as `/users/{id}`. */
  path: string;
  client: string;
  call: string;
}

export function endpoints(root: string): Endpoint[] {
  return listFiles(root, 'src/clients', /\.ts$/).flatMap((file) =>
    clientRequests(readFileSync(join(root, file), 'utf8')).map(({ name, method, path }) => ({
      method,
      path: `/${path.replace(/\$\{(\w+)[^}]*\}/g, '{$1}')}`,
      client: file,
      call: name,
    })),
  );
}

/** Requirements and API specifications, by file name. Fixtures of installed skills do not count. */
export const findDocuments = (root: string) =>
  listFiles(root, '.', /(brd|srs|requirement|user-stor|acceptance|openapi|swagger|postman)[^/]*\.(md|ya?ml|json|docx|pdf|xlsx|csv)$/i).filter((path) => !path.startsWith('.claude/'));

interface PackageJson {
  packageManager?: string;
  scripts?: Record<string, string>;
}

function readJson(path: string): Record<string, unknown> {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function packageManager(root: string, declared?: string): string {
  if (declared) return declared;
  const locks: [file: string, name: string][] = [['bun.lock', 'bun'], ['pnpm-lock.yaml', 'pnpm'], ['yarn.lock', 'yarn'], ['package-lock.json', 'npm']];
  return locks.find(([file]) => existsSync(join(root, file)))?.[1] ?? 'unknown';
}

function installedVersion(root: string, name: string): string {
  const { version } = readJson(findModule(root, `${name}/package.json`) ?? '');
  return typeof version === 'string' ? version : 'not installed';
}

/** Facts that depend only on the files in the project. Contains no value of an env variable. */
export function describeProject(root: string): string {
  const pkg = readJson(join(root, 'package.json')) as PackageJson;
  const specs = listFiles(root, 'tests', /\.spec\.ts$/);
  const tsconfig = existsSync(join(root, 'tsconfig.json')) ? readFileSync(join(root, 'tsconfig.json'), 'utf8') : '';
  const flags = ['strict', 'noUnusedLocals', 'noUnusedParameters', 'noUncheckedIndexedAccess'].filter((flag) => new RegExp(`"${flag}"\\s*:\\s*true`).test(tsconfig));
  const formatter = ['prettier', '@biomejs/biome'].find((name) => findModule(root, `${name}/package.json`));
  const documents = findDocuments(root);
  const line = (items: string[]) => (items.length > 0 ? items.join(', ') : 'none');

  return [
    `- Package manager: ${packageManager(root, pkg.packageManager)}`,
    `- Installed: Playwright ${installedVersion(root, '@playwright/test')}, TypeScript ${installedVersion(root, 'typescript')} (${line(flags)}), ESLint ${installedVersion(root, 'eslint')}, formatter ${formatter ?? 'none'}`,
    `- Scripts: ${line(Object.keys(pkg.scripts ?? {}))}`,
    '- Specs:',
    ...specs.map((spec) => `  - ${spec}: ${idRanges(testIds(readFileSync(join(root, spec), 'utf8')))}`),
    '- Endpoints with a client:',
    ...endpoints(root).map(({ method, path, client, call }) => `  - ${method} ${path}: ${call}() in ${client}`),
    `- Fixtures: ${line(listFiles(root, 'src/fixtures', /\.ts$/))}`,
    `- Requirements and API specifications: ${documents.length > 0 ? documents.join(', ') : 'none in the project. Ask for them before claiming BRD coverage.'}`,
    `- Agents: ${line(listFiles(root, '.claude/agents', /\.md$/).map((path) => path.replace(/^.*\/|\.md$/g, '')))}`,
  ].join('\n');
}

/** `CRUD-01, CRUD-02, CRUD-03` becomes `CRUD-01 to CRUD-03`. */
export function idRanges(ids: string[]): string {
  const groups = new Map<string, string[]>();
  for (const id of [...new Set(ids)].sort()) {
    const prefix = id.replace(/-\d+$/, '');
    groups.set(prefix, [...(groups.get(prefix) ?? []), id]);
  }
  return [...groups.values()].map((group) => (group.length > 1 ? `${group[0]} to ${group.at(-1)} (${group.length})` : group[0])).join(', ') || 'no IDs';
}

/** Which variables are set, never their values. */
export function describeEnvironment(root: string): string {
  const example = readEnvFile(root, '.env.example');
  const env = readEnvFile(root);
  if (!env.exists) return `.env is missing. Run: cp .env.example .env`;
  const missing = example.names.filter((name) => !env.names.includes(name));
  const problems = [...missing.map((name) => `${name} is missing`), ...env.empty.map((name) => `${name} is empty`)];
  const mock = env.settings.USE_MOCK_API === 'true' ? 'starts the fake API' : 'does not start the fake API';
  return `.env sets ${env.names.length} variables (${problems.length > 0 ? problems.join(', ') : 'none missing'}). Target: ${apiTarget(root)}. Playwright ${mock}.`;
}
