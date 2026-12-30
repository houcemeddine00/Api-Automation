import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { redact } from './security-checks';

const MAX_LOG_BYTES = 512 * 1024;
const MAX_SESSION_AGE_MS = 14 * 24 * 60 * 60 * 1000;

/** `ok` is null when the output does not show the result. */
export interface RunEvent {
  type: 'run';
  kind: 'test' | 'typecheck' | 'lint' | 'hooks-test';
  ok: boolean | null;
  summary: string;
  failed: string[];
  args: string[];
}

export type SessionEvent = { ts: number; agent?: string } & (
  | { type: 'start'; source: string }
  | { type: 'prompt'; api: boolean; text: string }
  | { type: 'change'; files: string[] }
  | RunEvent
  | { type: 'failure'; category: string; key: string; detail: string }
  | { type: 'denied'; rule: string }
  | { type: 'stop-block'; findings: string[] }
  | { type: 'verified' }
);

type NewEvent = SessionEvent extends infer E ? (E extends unknown ? Omit<E, 'ts'> : never) : never;

export const logDir = (root: string) => join(root, '.claude', 'hooks', 'logs');
const sessionDir = (root: string) => join(logDir(root), 'sessions');
const sessionFile = (root: string, session: string, extension = 'jsonl') =>
  join(sessionDir(root), `${session.replace(/[^\w-]/g, '_') || 'unknown'}.${extension}`);

/** Copy of execution-state.md for one session, because several sessions can work in the same folder. */
export const stateFile = (root: string, session: string) => sessionFile(root, session, 'md');

/** Masks secrets in every string of a value, at any depth. */
function redactAll(_key: string, value: unknown): unknown {
  return typeof value === 'string' ? redact(value) : value;
}

/** Appends one line to logs/hooks.jsonl. One old file is kept, so logs never exceed about 1 MB. */
export function log(root: string, entry: { hook: string; status: string; [detail: string]: unknown }): void {
  const file = join(logDir(root), 'hooks.jsonl');
  mkdirSync(logDir(root), { recursive: true });
  try {
    if (existsSync(file) && statSync(file).size > MAX_LOG_BYTES) {
      renameSync(file, join(logDir(root), 'hooks.1.jsonl'));
    }
  } catch {
    // Another hook is rotating the same file.
  }
  appendFileSync(file, `${JSON.stringify({ ts: new Date().toISOString(), ...entry }, redactAll)}\n`);
}

/** Append-only, because hooks of parallel tool calls write at the same time. */
export function record(root: string, session: string, event: NewEvent): void {
  mkdirSync(sessionDir(root), { recursive: true });
  appendFileSync(sessionFile(root, session), `${JSON.stringify({ ts: Date.now(), ...event }, redactAll)}\n`);
}

export function readEvents(root: string, session: string): SessionEvent[] {
  const file = sessionFile(root, session);
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .flatMap((line) => {
      try {
        return [JSON.parse(line) as SessionEvent];
      } catch {
        return [];
      }
    });
}

export function removeOldSessions(root: string): void {
  if (!existsSync(sessionDir(root))) return;
  for (const name of readdirSync(sessionDir(root))) {
    const file = join(sessionDir(root), name);
    if (/\.(jsonl|md)$/.test(name) && Date.now() - statSync(file).mtimeMs > MAX_SESSION_AGE_MS) rmSync(file, { force: true });
  }
}
