import { resolve } from 'node:path';
import { log } from './logging';

/** Fields documented at https://code.claude.com/docs/en/hooks. Each event sends only some of them. */
export interface HookInput {
  session_id: string;
  cwd: string;
  hook_event_name: string;
  transcript_path?: string;
  agent_id?: string;
  agent_type?: string;
  source?: string;
  prompt?: string;
  tool_name?: string;
  tool_input?: Record<string, unknown>;
  tool_response?: unknown;
  error?: string;
  is_interrupt?: boolean;
  duration_ms?: number;
  stop_hook_active?: boolean;
  last_assistant_message?: string;
  background_tasks?: { type?: string; status?: string }[];
  agent_transcript_path?: string;
  trigger?: string;
}

export interface HookResult {
  /** JSON for Claude Code, or plain text (PreCompact only). Nothing is printed without it. */
  output?: Record<string, unknown> | string;
  /** Written to the log. */
  status?: string;
  detail?: Record<string, unknown>;
}

export const projectRoot = resolve(process.env.CLAUDE_PROJECT_DIR ?? resolve(import.meta.dirname, '../../..'));

export const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/** The text of a tool result, whatever its shape. */
export function responseText(response: unknown): string {
  if (typeof response === 'string') return response;
  if (typeof response !== 'object' || response === null) return '';
  const { stdout, stderr } = response as Record<string, unknown>;
  if (stdout === undefined && stderr === undefined) return JSON.stringify(response);
  return `${text(stdout)}\n${text(stderr)}`;
}

export const context = (hookEventName: string, additionalContext: string) => ({
  hookSpecificOutput: { hookEventName, additionalContext },
});

/**
 * Reads stdin, runs the handler, prints its output and logs the result.
 * A hook that breaks must not stop Claude, so errors exit with 1 (non-blocking) unless `onError` gives an output.
 */
export async function runHook(
  hook: string,
  handler: (input: HookInput, root: string) => HookResult | undefined | Promise<HookResult | undefined>,
  onError?: () => Record<string, unknown>,
): Promise<void> {
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  try {
    let raw = '';
    for await (const chunk of process.stdin) raw += String(chunk);
    const input = JSON.parse(raw) as HookInput;
    if (typeof input !== 'object' || input === null || !input.session_id) throw new Error('stdin is not a hook input');

    const result = (await handler(input, projectRoot)) ?? {};
    const { output } = result;
    if (output !== undefined) process.stdout.write(typeof output === 'string' ? output : JSON.stringify(output));
    log(projectRoot, {
      hook,
      status: result.status ?? 'ok',
      ms: ms(),
      session: input.session_id,
      ...(input.tool_name && { tool: input.tool_name }),
      ...(input.agent_type && { agent: input.agent_type }),
      ...result.detail,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    try {
      log(projectRoot, { hook, status: 'error', ms: ms(), error: message });
    } catch {
      // The log folder is not writable. The message below is still shown.
    }
    if (onError) {
      process.stdout.write(JSON.stringify(onError()));
      return;
    }
    console.error(`${hook} hook failed: ${message}`);
    process.exitCode = 1;
  }
}
