import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { findModule } from './file-validator';
import { logDir } from './logging';

export interface Issue {
  file: string;
  line: number;
  /** Such as `TS2304` or an ESLint rule name. */
  rule: string;
  category: string;
  message: string;
}

export interface CheckResult {
  /** `unavailable`: the tool is not installed, crashed or took too long. */
  status: 'ok' | 'failed' | 'unavailable';
  issues: Issue[];
  detail?: string;
}

function runTool(root: string, script: string, args: string[], timeout: number): Promise<{ code: number | null; output: string }> {
  return new Promise((done) => {
    const child = spawn(process.execPath, ['--no-env-file', script, ...args], { cwd: root, timeout, windowsHide: true });
    let output = '';
    child.stdout.on('data', (data) => (output += String(data)));
    child.stderr.on('data', (data) => (output += String(data)));
    child.on('error', (error) => done({ code: null, output: error.message }));
    child.on('close', (code) => done({ code, output }));
  });
}

function categoryOf(code: string): string {
  if (/^TS(2304|2305|2307|2552|2613|2614|2724|18004)$/.test(code)) return 'missing import';
  if (/^TS(6133|6138|6192|6196|6198)$/.test(code) || code.endsWith('no-unused-vars')) return 'unused code';
  if (/^TS1\d{3}$/.test(code)) return 'syntax';
  return code.startsWith('TS') ? 'type' : 'lint';
}

export function parseTypeErrors(output: string): Issue[] {
  return [...output.matchAll(/^(.+?)\((\d+),\d+\): error (TS\d+): (.*)$/gm)].map(([, file = '', line = '', rule = '', message = '']) => ({
    file: file.replaceAll('\\', '/'),
    line: Number(line),
    rule,
    category: categoryOf(rule),
    message,
  }));
}

export async function typecheck(root: string, timeout = 45_000): Promise<CheckResult> {
  const script = findModule(root, 'typescript/bin/tsc');
  if (!script || !existsSync(join(root, 'tsconfig.json'))) return { status: 'unavailable', issues: [], detail: 'TypeScript is not installed.' };
  const cache = join(logDir(root), 'cache.tsbuildinfo');
  const result = await runTool(root, script, ['--noEmit', '--pretty', 'false', '--incremental', '--tsBuildInfoFile', cache], timeout);
  if (result.code === 0) return { status: 'ok', issues: [] };
  const issues = parseTypeErrors(result.output);
  return issues.length > 0 ? { status: 'failed', issues } : { status: 'unavailable', issues, detail: `tsc gave no result (exit code ${result.code}).` };
}

interface LintFile {
  filePath: string;
  messages: { ruleId: string | null; severity: number; line?: number; message: string }[];
}

export async function lint(root: string, files: string[], timeout = 45_000): Promise<CheckResult> {
  const script = findModule(root, 'eslint/bin/eslint.js');
  if (!script) return { status: 'unavailable', issues: [], detail: 'ESLint is not installed.' };
  const existing = files.filter((file) => existsSync(join(root, file)));
  if (existing.length === 0) return { status: 'ok', issues: [] };
  const { code, output } = await runTool(root, script, ['--format', 'json', '--no-warn-ignored', ...existing], timeout);
  try {
    const issues = (JSON.parse(output.slice(output.indexOf('['))) as LintFile[]).flatMap(({ filePath, messages }) =>
      messages
        .filter(({ severity }) => severity === 2)
        .map(({ ruleId, line, message }) => ({
          file: relative(root, filePath).replaceAll('\\', '/'),
          line: line ?? 1,
          rule: ruleId ?? 'parser',
          category: categoryOf(ruleId ?? ''),
          message: message.split('\n')[0] ?? '',
        })),
    );
    return { status: issues.length > 0 ? 'failed' : 'ok', issues };
  } catch {
    return { status: 'unavailable', issues: [], detail: `ESLint gave no result (exit code ${code}).` };
  }
}

/** Uses Prettier when the project has it. Without a formatter, only checks what no style guide allows. */
export async function checkFormat(root: string, file: string): Promise<Issue[]> {
  const issue = (line: number, message: string): Issue => ({ file, line, rule: 'format', category: 'format', message });
  const prettier = findModule(root, 'prettier/bin/prettier.cjs');
  if (prettier) {
    const { code } = await runTool(root, prettier, ['--check', file], 15_000);
    return code === 1 ? [issue(1, 'Not formatted. Run Prettier on this file.')] : [];
  }
  const code = readFileSync(join(root, file), 'utf8');
  const lines = code.split(/\r?\n/);
  const first = (pattern: RegExp) => lines.findIndex((line) => pattern.test(line)) + 1;
  const issues: Issue[] = [];
  if (first(/^\t/)) issues.push(issue(first(/^\t/), 'Tab indentation. This project uses two spaces.'));
  if (first(/[ \t]$/)) issues.push(issue(first(/[ \t]$/), 'Trailing spaces.'));
  if (code !== '' && !code.endsWith('\n')) issues.push(issue(lines.length, 'No newline at the end of the file.'));
  return issues;
}

export const describeIssue = ({ file, line, rule, category, message }: Issue) => `${file}:${line} [${category}] ${rule}: ${message.slice(0, 240)}`;

/** One line per problem. The same problem on many lines of a file is listed once. */
export function describeIssues(issues: Issue[]): string[] {
  const groups = new Map<string, Issue[]>();
  for (const issue of issues) {
    const key = `${issue.file} ${issue.rule} ${issue.message}`;
    groups.set(key, [...(groups.get(key) ?? []), issue]);
  }
  return [...groups.values()].flatMap(([first, ...others]) => {
    if (!first) return [];
    const lines = others.slice(0, 10).map(({ line }) => line).join(', ');
    return [others.length > 0 ? `${describeIssue(first)} Also on line ${lines}${others.length > 10 ? ` and ${others.length - 10} more` : ''}.` : describeIssue(first)];
  });
}

export interface TestCounts {
  passed: number;
  failed: number;
  skipped: number;
  flaky: number;
  didNotRun: number;
  failedTitles: string[];
}

/** Reads the summary of Playwright's list reporter. Undefined when the output has none. */
export function parseTestOutput(output: string): TestCounts | undefined {
  const plain = output.replace(/\u001b\[[\d;]*m/g, '');
  const count = (word: string) => Number(new RegExp(`^\\s*(\\d+) ${word}\\b`, 'm').exec(plain)?.[1] ?? 0);
  const counts = { passed: count('passed'), failed: count('failed'), skipped: count('skipped'), flaky: count('flaky'), didNotRun: count('did not run') };
  if (Object.values(counts).every((value) => value === 0)) return undefined;
  const titles = [...plain.matchAll(/^\s+(?:\d+\) )?(?:\[\w+\] › )?(\S+\.spec\.ts:\d+:\d+ › .+?)\s*─*$/gm)].map(([, title = '']) => title.trim());
  return { ...counts, failedTitles: [...new Set(titles)].slice(0, 20) };
}

export const describeCounts = ({ passed, failed, skipped, flaky, didNotRun }: TestCounts) =>
  Object.entries({ passed, failed, skipped, flaky, 'did not run': didNotRun })
    .filter(([name, value]) => value > 0 || name === 'passed')
    .map(([name, value]) => `${value} ${name}`)
    .join(', ');
