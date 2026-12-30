// PostToolUse: checks an edited TypeScript file, and remembers changes and check results for the Stop hook.
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { reviewSource } from './utils/file-validator';
import { context, runHook, responseText, text } from './utils/hook-input';
import { readEvents, record } from './utils/logging';
import { checkFormat, describeIssue, describeIssues, lint, typecheck } from './utils/quality-checks';
import { changedDuring, readRuns } from './utils/runs';

const MAX_ISSUES = 15;

await runHook('PostToolUse', async (input, root) => {
  const { session_id: session, tool_name: tool = '', tool_input: toolInput = {}, agent_id: agent } = input;

  if (tool === 'Bash' || tool === 'PowerShell') {
    const options = { shell: tool === 'Bash' ? ('bash' as const) : ('powershell' as const), root, cwd: input.cwd };
    // A background command has no result yet.
    const runs = toolInput.run_in_background === true ? [] : readRuns(text(toolInput.command), options, responseText(input.tool_response), true);
    const known = readEvents(root, session);
    const lastChange = known.findLast((event) => event.type === 'change')?.ts ?? 0;
    const duration = Math.min(input.duration_ms ?? 0, Date.now() - lastChange);
    const files = changedDuring(root, duration, text(toolInput.command)).filter((file) => !known.some((event) => event.type === 'change' && event.files.includes(file) && event.ts > Date.now() - duration - 1500));
    if (files.length > 0) record(root, session, { type: 'change', files, agent });
    for (const run of runs) record(root, session, { ...run, agent });
    return { status: runs.length > 0 ? 'recorded' : 'ok', detail: { ...(runs.length > 0 && { runs: runs.map(({ kind, ok, summary }) => `${kind}: ${ok} (${summary})`) }), ...(files.length > 0 && { files }) } };
  }

  const path = text(toolInput.file_path) || text(toolInput.notebook_path);
  const file = relative(root, resolve(input.cwd, path)).replaceAll('\\', '/');
  if (!path || file.startsWith('..') || /^[a-z]:/i.test(file)) return undefined;
  record(root, session, { type: 'change', files: [file], agent });
  if (!/\.[cm]?ts$/.test(file) || /(^|\/)node_modules\//.test(file) || !existsSync(join(root, file))) return { detail: { file } };

  const code = readFileSync(join(root, file), 'utf8');
  const [types, style, format, rules] = await Promise.all([typecheck(root), lint(root, [file]), checkFormat(root, file), reviewSource(root, file, code)]);
  const own = [...types.issues.filter((issue) => issue.file === file), ...style.issues];
  const elsewhere = types.issues.filter((issue) => issue.file !== file);
  const errors = [...describeIssues(own), ...rules.filter(({ level }) => level === 'error').map(({ line, message }) => `${file}:${line} [project rule] ${message}`)];
  const warnings = [...rules.filter(({ level }) => level === 'warning').map(({ line, message }) => `${file}:${line} ${message}`), ...format.map(describeIssue)];
  const skipped = [types, style].flatMap(({ status, detail }) => (status === 'unavailable' && detail ? [detail] : []));

  const lines: string[] = [];
  if (errors.length > 0) lines.push(`${file} has ${errors.length} problem(s):`, ...errors.slice(0, MAX_ISSUES).map((item) => `- ${item}`));
  if (elsewhere.length > 0) lines.push(`Type errors in other files, maybe caused by this change: ${elsewhere.slice(0, 5).map(describeIssue).join('; ')}`);
  if (warnings.length > 0) lines.push('Check these points, and ignore the ones that are intended:', ...warnings.slice(0, MAX_ISSUES).map((item) => `- ${item}`));
  if (skipped.length > 0) lines.push(`Not checked: ${skipped.join(' ')}`);
  if (lines.length === 0) return { detail: { file } };

  const message = lines.join('\n');
  const detail = { file, errors: errors.length, elsewhere: elsewhere.length, warnings: warnings.length, issues: errors.slice(0, 5) };
  if (errors.length === 0) return { output: context('PostToolUse', message), status: 'warnings', detail };
  // The edit stays. "block" only puts the reason in front of Claude.
  return { output: { decision: 'block', reason: `${message}\nIf the next edit of this change solves them, continue. Otherwise fix them now.` }, status: 'quality-failure', detail };
});
