// PreToolUse: denies what is never right, and asks the user about what may be right. All other calls keep the normal permission rules.
import { relative, resolve } from 'node:path';
import { validateCommand, type Verdict } from './utils/command-validator';
import { validateFileChange } from './utils/file-validator';
import { runHook, text } from './utils/hook-input';
import { record } from './utils/logging';
import { isEnvFile } from './utils/security-checks';

const answer = ({ decision, reason }: Pick<Verdict, 'decision' | 'reason'>) => ({
  hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: `[project hook] ${reason}` },
});

function check(tool: string, input: Record<string, unknown>, cwd: string, root: string): Verdict | undefined {
  if (tool === 'Bash' || tool === 'PowerShell') {
    return validateCommand(text(input.command), { shell: tool === 'Bash' ? 'bash' : 'powershell', root, cwd });
  }
  if (tool === 'Read' || tool === 'Grep') {
    const path = text(input.file_path) || text(input.path);
    const listsOnly = tool === 'Grep' && input.output_mode !== 'content';
    if (!listsOnly && (isEnvFile(path) || (tool === 'Grep' && /(^|\/)\.env(?!\.example)/.test(text(input.glob))))) {
      return { decision: 'deny', rule: 'credential-output', reason: 'Env files hold credentials. Read .env.example for the names, or run: cut -d= -f1 .env' };
    }
    return undefined;
  }
  const path = text(input.file_path);
  if (!path) return undefined;
  return validateFileChange(root, relative(root, resolve(cwd, path)), tool, input);
}

await runHook(
  'PreToolUse',
  (input, root) => {
    const verdict = check(input.tool_name ?? '', input.tool_input ?? {}, input.cwd ?? root, root);
    if (!verdict) return undefined;
    record(root, input.session_id, { type: 'denied', rule: `${verdict.decision}:${verdict.rule}` });
    return { output: answer(verdict), status: verdict.decision, detail: { rule: verdict.rule, reason: verdict.reason } };
  },
  // Without a check, the user decides.
  () => answer({ decision: 'ask', reason: 'The safety check failed to run, so please review this call. Details: .claude/hooks/logs/hooks.jsonl' }),
);
