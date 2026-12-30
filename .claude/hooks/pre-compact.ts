// PreCompact: saves the progress to .claude/context/execution-state.md, and tells the summary what to keep.
import { closeSync, existsSync, fstatSync, openSync, readFileSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { collectWork } from './utils/completion';
import { testIds } from './utils/file-validator';
import { runHook } from './utils/hook-input';
import { readEvents, type SessionEvent } from './utils/logging';
import { endpoints, idRanges, readState, writeState } from './utils/project-context';
import { redact } from './utils/security-checks';

const NOTES = /<!-- notes -->[\s\S]*?<!-- \/notes -->/;

/** Claude's last texts in the transcript. Only the end of the file is read, because transcripts get large. */
function lastTexts(path: string | undefined): string[] {
  if (!path || !existsSync(path)) return [];
  const file = openSync(path, 'r');
  try {
    const size = fstatSync(file).size;
    const buffer = Buffer.alloc(Math.min(size, 256 * 1024));
    readSync(file, buffer, 0, buffer.length, size - buffer.length);
    return buffer.toString('utf8').split('\n').flatMap((line) => {
      try {
        const entry = JSON.parse(line) as { type?: string; isSidechain?: boolean; message?: { content?: unknown } };
        if (entry.type !== 'assistant' || entry.isSidechain || !Array.isArray(entry.message?.content)) return [];
        return (entry.message.content as { type?: string; text?: string }[]).flatMap(({ type, text }) => (type === 'text' && text?.trim() ? [text.trim()] : []));
      } catch {
        return [];
      }
    });
  } finally {
    closeSync(file);
  }
}

const bullets = (items: string[], empty = 'none') => (items.length > 0 ? items.map((item) => `- ${item}`).join('\n') : `- ${empty}`);
const of = <T extends SessionEvent['type']>(events: SessionEvent[], type: T) => events.filter((event): event is Extract<SessionEvent, { type: T }> => event.type === type);

await runHook('PreCompact', (input, root) => {
  const events = readEvents(root, input.session_id);
  const prompts = of(events, 'prompt');
  const files = [...new Set(of(events, 'change').flatMap((event) => event.files))];
  const read = (file: string) => (existsSync(join(root, file)) ? readFileSync(join(root, file), 'utf8') : '');
  const specs = files.filter((file) => file.endsWith('.spec.ts'));
  const specCode = specs.map(read).join('\n');
  const usedClients = endpoints(root).filter(({ call, client }) => {
    const fixture = `${/([\w-]+)\.client\.ts$/.exec(client)?.[1] ?? ''}Client`;
    return new RegExp(`\\b${fixture}\\b[^;\\n]*\\.${call}\\(`).test(specCode);
  });
  const requirements = [...new Set([...prompts.map(({ text }) => text), ...files.filter((file) => file.endsWith('.md')).map(read)].join('\n').match(/\b(?:BR|REQ|FR|NFR|US|AC)-\d+\b/g) ?? [])];
  const runs = of(events, 'run');
  const lastTest = runs.findLast(({ kind }) => kind === 'test');
  const pending = collectWork(events);
  const lastText = lastTexts(input.transcript_path).at(-1);
  const time = (ts: number) => new Date(ts).toISOString().slice(0, 16).replace('T', ' ');
  const notes = NOTES.exec(readState(root, input.session_id))?.[0];

  const state = `# Execution state

Written by the PreCompact hook. Session: ${input.session_id}. Saved: ${time(Date.now())} UTC, before ${input.trigger ?? 'auto'} compaction.

## Objective
${bullets([...new Set([prompts[0], ...prompts.slice(-3)].flatMap((prompt) => (prompt ? [prompt.text] : [])))], 'not recorded')}

## Progress
Last message before compaction:

${lastText ? lastText.slice(0, 1200).split('\n').map((line) => `> ${line}`).join('\n') : '> not available'}

## Modified files
${bullets(files.slice(-40))}

## API under test
- Endpoints in the changed specs: ${usedClients.map(({ method, path }) => `${method} ${path}`).join(', ') || 'none'}
- Requirement IDs: ${requirements.slice(0, 40).join(', ') || 'none'}
- Test IDs in the changed specs: ${specs.length > 0 ? idRanges(testIds(specCode)) : 'none'}

## Verification
${bullets(runs.slice(-6).map(({ ts, kind, ok, summary }) => `${time(ts)} ${kind}: ${ok === null ? 'unknown' : ok ? 'ok' : 'FAILED'} (${summary})`), 'nothing was run')}
- Changed since the last verification: ${[...pending.changed.keys()].slice(0, 20).join(', ') || 'nothing'}

## Known failures and blocks
${bullets([
  ...(lastTest?.ok === false ? lastTest.failed.map((title) => `Failing test: ${title}`) : []),
  ...of(events, 'failure').slice(-5).map(({ ts, category, detail }) => `${time(ts)} ${category}: ${detail}`),
  ...of(events, 'denied').slice(-5).map(({ ts, rule }) => `${time(ts)} stopped by a safety rule (${rule})`),
])}

## Notes
Decisions, blocked scenarios, open bugs and next steps. Claude may edit between the markers; the text is kept for this session.
${notes ?? '<!-- notes -->\n<!-- /notes -->'}
`;
  writeState(root, input.session_id, redact(state));

  // Plain text output of this event becomes instructions for the summary.
  const instructions = `Keep these points in the summary, in this order: the user's current objective; progress and what remains; modified files; architectural decisions with their reason; API endpoints under test; requirement IDs; test cases created, by ID; test results with exact counts from real runs; known failures; blocked scenarios; unresolved bugs; next actions. Mark what was not verified. Leave out passwords, tokens, authorization headers and full payloads. The facts recorded by the hooks are in .claude/context/execution-state.md.`;
  return { output: instructions, detail: { trigger: input.trigger, files: files.length } };
});
