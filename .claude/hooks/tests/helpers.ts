import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { after } from 'node:test';
import { record } from '../utils/logging';

export const realRoot = resolve(import.meta.dirname, '../../..');

const COPIED = ['package.json', 'tsconfig.json', 'eslint.config.mjs', 'playwright.config.ts', '.env.example', 'src', 'tests', 'mock-api', '.claude/context', '.claude/skills', '.claude/agents'];

/** A copy of the project, so that no test touches the real one. Inside it, so that node_modules is found. */
export class Sandbox {
  readonly root = join(realRoot, 'test-results', `hooks-${randomUUID().slice(0, 8)}`);
  readonly session = randomUUID();

  constructor() {
    mkdirSync(this.root, { recursive: true });
    for (const item of COPIED) {
      if (existsSync(join(realRoot, item))) cpSync(join(realRoot, item), join(this.root, item), { recursive: true });
    }
    rmSync(join(this.root, '.claude/context/execution-state.md'), { force: true });
    this.write('.env', this.read('.env.example').replace(/(PASSWORD)=.*/g, '$1=Sandbox-Secret-1'));
  }

  path = (file: string) => join(this.root, file);
  read = (file: string) => readFileSync(this.path(file), 'utf8');
  write(file: string, content: string): void {
    mkdirSync(dirname(this.path(file)), { recursive: true });
    writeFileSync(this.path(file), content);
  }
  remove = () => rmSync(this.root, { recursive: true, force: true });

  /** Records a change as PostToolUse does, without its slow type check. */
  change = (file: string, agent?: string) => record(this.root, this.session, { type: 'change', files: [file], agent });

  /** Runs a hook the way .claude/settings.json does. */
  async run(hook: string, input: Record<string, unknown> | string): Promise<HookRun> {
    const stdin = typeof input === 'string' ? input : JSON.stringify({ session_id: this.session, cwd: this.root, ...input });
    const child = spawn(process.execPath, ['--no-env-file', join(realRoot, '.claude/hooks', `${hook}.ts`)], {
      cwd: this.root,
      env: { ...process.env, API_BASE_URL: undefined, CLAUDE_PROJECT_DIR: this.root },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (data) => (stdout += String(data)));
    child.stderr.on('data', (data) => (stderr += String(data)));
    child.stdin.end(stdin);
    const code = await new Promise<number | null>((done) => child.on('close', done));
    let json: HookOutput = {};
    try {
      json = JSON.parse(stdout) as HookOutput;
    } catch {
      // No output, or plain text.
    }
    return { code, stdout, stderr, json, context: json.hookSpecificOutput?.additionalContext ?? '' };
  }

  log = () => (existsSync(this.path('.claude/hooks/logs/hooks.jsonl')) ? this.read('.claude/hooks/logs/hooks.jsonl') : '');
}

interface HookOutput {
  decision?: string;
  reason?: string;
  systemMessage?: string;
  hookSpecificOutput?: { hookEventName: string; additionalContext?: string; permissionDecision?: string; permissionDecisionReason?: string };
}

export interface HookRun {
  code: number | null;
  stdout: string;
  stderr: string;
  json: HookOutput;
  context: string;
}

/** Returns a function that makes sandboxes, which are removed after the tests of the file. */
export function sandboxes(): () => Sandbox {
  const all: Sandbox[] = [];
  after(() => all.forEach((sandbox) => sandbox.remove()));
  return () => {
    const sandbox = new Sandbox();
    all.push(sandbox);
    return sandbox;
  };
}

export const bash = (command: string) => ({ tool_name: 'Bash', tool_input: { command } });
export const passed = { stdout: '  43 passed (3.7s)\n', stderr: '' };
export const edited = (sandbox: Sandbox, file: string) => ({ tool_name: 'Edit', tool_input: { file_path: sandbox.path(file), old_string: 'a', new_string: 'b' } });
