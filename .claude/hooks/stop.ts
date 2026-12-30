// Stop: compares the work of this session with its evidence before Claude finishes.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { collectWork, reviewClaims, reviewDocuments, reviewTestRuns } from './utils/completion';
import { reviewSource } from './utils/file-validator';
import { runHook } from './utils/hook-input';
import { readEvents, record } from './utils/logging';
import { checkFormat, describeIssue, describeIssues, lint, typecheck } from './utils/quality-checks';

/** Per user prompt. After that Claude may finish, and the user sees what is open. */
const MAX_BLOCKS = 2;

await runHook('Stop', async (input, root) => {
  const session = input.session_id;
  // Claude is only waiting. It stops again when the background work ends.
  if (input.background_tasks?.some(({ status }) => status === 'running' || status === 'pending')) return { status: 'waiting' };

  const events = readEvents(root, session);
  const message = input.last_assistant_message ?? '';
  const current = events.slice(events.findLastIndex((event) => event.type === 'prompt') + 1);
  const isTestTask = events.some((event) => event.type === 'prompt' && event.api) || current.some((event) => event.type === 'run');
  const work = collectWork(events);
  const sources = work.code.filter((file) => /\.[cm]?ts$/.test(file) && existsSync(join(root, file)));

  const findings: string[] = [];
  const skipped: string[] = [];
  if (work.code.length > 0) {
    const [types, style, reviews, formats] = await Promise.all([
      typecheck(root, 60_000),
      lint(root, sources, 60_000),
      Promise.all(sources.map(async (file) => (await reviewSource(root, file, readFileSync(join(root, file), 'utf8'))).filter(({ level }) => level === 'error').map(({ line, message: text }) => `${file}:${line} ${text}`))),
      Promise.all(sources.map((file) => checkFormat(root, file))),
    ]);
    if (types.issues.length > 0) findings.push(`Type check fails:\n${describeIssues(types.issues).slice(0, 8).map((issue) => `  - ${issue}`).join('\n')}`);
    if (style.issues.length > 0) findings.push(`Lint fails:\n${describeIssues(style.issues).slice(0, 8).map((issue) => `  - ${issue}`).join('\n')}`);
    findings.push(...reviews.flat().slice(0, 8), ...formats.flat().slice(0, 5).map(describeIssue));
    skipped.push(...[types, style].flatMap(({ status, detail }) => (status === 'unavailable' && detail ? [detail] : [])));
  }
  findings.push(...reviewTestRuns(work, message), ...reviewDocuments(root, work), ...reviewClaims(root, work, message, isTestTask));

  const note = skipped.length > 0 ? `Not verified: ${skipped.join(' ')}` : '';
  if (findings.length === 0) {
    if (work.changed.size > 0) record(root, session, { type: 'verified' });
    return { output: note ? { systemMessage: note } : undefined, status: work.changed.size > 0 ? 'verified' : 'nothing-to-verify' };
  }

  const blocks = current.filter((event) => event.type === 'stop-block').length;
  const detail = { findings: findings.map((finding) => finding.slice(0, 300)), attempt: blocks + 1 };
  if (blocks >= MAX_BLOCKS) {
    return { output: { systemMessage: `Finished with open points:\n${[...findings, note].filter(Boolean).map((finding) => `- ${finding}`).join('\n')}` }, status: 'released', detail };
  }
  record(root, session, { type: 'stop-block', findings: detail.findings });
  const reason = [
    'The work is not verified yet:',
    ...findings.map((finding) => `- ${finding}`),
    ...(note ? [note] : []),
    'Fix these points if they belong to your task. If one cannot be fixed or was there before, say so plainly in the final answer: what is not done, not run or still failing.',
  ].join('\n');
  return { output: { decision: 'block', reason }, status: 'blocked', detail };
});
