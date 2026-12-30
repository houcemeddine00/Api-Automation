// PostToolUseFailure: names the kind of failure and the next step, and stops retry loops. It never runs anything itself.
import { validateCommand } from './utils/command-validator';
import { diagnose, summarize } from './utils/failure';
import { context, runHook, text } from './utils/hook-input';
import { readEvents, record } from './utils/logging';
import { changedDuring, readRuns } from './utils/runs';

const MAX_TRIES = 3;

await runHook('PostToolUseFailure', (input, root) => {
  const { session_id: session, tool_name: tool = '', tool_input: toolInput = {}, error = '', agent_id: agent } = input;
  if (input.is_interrupt) return { status: 'interrupted' };

  const command = text(toolInput.command);
  const isShell = tool === 'Bash' || tool === 'PowerShell';
  // grep, diff and test use exit code 1 as an answer.
  if (isShell && /^(Exit code 1)?\s*$/.test(error)) return { status: 'no-output' };

  const options = { shell: tool === 'PowerShell' ? ('powershell' as const) : ('bash' as const), root, cwd: input.cwd };
  if (isShell) {
    const files = changedDuring(root, input.duration_ms ?? 0, command);
    if (files.length > 0) record(root, session, { type: 'change', files, agent });
    for (const run of readRuns(command, options, error, false)) record(root, session, { ...run, agent });
  }

  const { category, advice } = diagnose(tool, error);
  const summary = summarize(error);
  const key = `${tool}:${(command || text(toolInput.file_path)).replace(/\s+/g, ' ').slice(0, 200)}`;
  const events = readEvents(root, session);
  const lastPrompt = events.findLastIndex((event) => event.type === 'prompt');
  const tries = 1 + events.slice(lastPrompt + 1).filter((event) => event.type === 'failure' && event.key === key).length;
  record(root, session, { type: 'failure', category, key, detail: summary, agent });

  const lines = [`Failure type: ${category}. ${summary}`, `Next step: ${advice}`];
  if (isShell && validateCommand(command, options)) lines.push('This command is destructive or sensitive. It may have worked in part: check the current state, and do not repeat it without asking the user.');
  if (tries >= MAX_TRIES) lines.push(`This call has now failed ${tries} times. Stop repeating it. Change the approach, or tell the user what blocks you.`);
  return { output: context('PostToolUseFailure', lines.join('\n')), status: 'classified', detail: { category, tries, summary } };
});
