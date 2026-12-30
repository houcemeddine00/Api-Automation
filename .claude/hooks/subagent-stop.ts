// SubagentStop: checks the result of a specialist agent, and sends it back once when something is missing.
import { closeSync, existsSync, openSync, readSync } from 'node:fs';
import { homedir } from 'node:os';
import { reviewDeliverable, specialistOf } from './utils/deliverable-validator';
import { runHook } from './utils/hook-input';
import { readEvents } from './utils/logging';

/** The first message in the agent's transcript is its task. */
function readTask(path: string | undefined): string {
  const file = path?.replace(/^~/, homedir());
  if (!file || !existsSync(file)) return '';
  const handle = openSync(file, 'r');
  try {
    const buffer = Buffer.alloc(64 * 1024);
    const length = readSync(handle, buffer, 0, buffer.length, 0);
    for (const line of buffer.toString('utf8', 0, length).split('\n')) {
      try {
        const entry = JSON.parse(line) as { type?: string; message?: { content?: unknown } };
        if (entry.type !== 'user') continue;
        const content = entry.message?.content;
        return typeof content === 'string' ? content : JSON.stringify(content ?? '');
      } catch {
        // Cut off at the end of the buffer.
      }
    }
    return '';
  } finally {
    closeSync(handle);
  }
}

await runHook('SubagentStop', (input, root) => {
  const type = input.agent_type ?? '';
  const kind = specialistOf(type, readTask(input.agent_transcript_path));
  if (!kind) return { status: 'not-a-specialist' };

  const files = [...new Set(readEvents(root, input.session_id).flatMap((event) => (event.type === 'change' && event.agent !== undefined && event.agent === input.agent_id ? event.files : [])))];
  const { problems, notes } = reviewDeliverable(root, kind, input.last_assistant_message ?? '', files);
  const detail = { kind, files, problems: problems.map((problem) => problem.slice(0, 300)), notes };
  if (problems.length === 0) return { output: notes.length > 0 ? { systemMessage: `${type || kind}: ${notes.join(' ')}` } : undefined, status: 'accepted', detail };

  const points = problems.map((problem) => `- ${problem}`).join('\n');
  // One correction only. A second block could go on forever.
  if (input.stop_hook_active) return { output: { systemMessage: `The result of ${type || kind} still has open points:\n${points}` }, status: 'released', detail };
  return {
    output: {
      decision: 'block',
      reason: `Your deliverable is incomplete:\n${points}\nCorrect it yourself, without starting other agents. Use only sources in the project. If a point does not apply, say why in your final answer.${notes.length > 0 ? `\nAlso consider: ${notes.join(' ')}` : ''}`,
    },
    status: 'returned',
    detail,
  };
});
