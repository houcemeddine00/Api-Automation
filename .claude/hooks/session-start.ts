// SessionStart: gives Claude the facts of the project, the testing standards and, after compaction, the saved progress.
import { context, runHook } from './utils/hook-input';
import { record, removeOldSessions } from './utils/logging';
import { describeEnvironment, describeProject, readContext, readState, writeContext } from './utils/project-context';

await runHook('SessionStart', (input, root) => {
  const source = input.source ?? 'startup';
  removeOldSessions(root);
  record(root, input.session_id, { type: 'start', source });

  const project = describeProject(root);
  writeContext(root, 'project-context.md', `# Project context\n\nWritten by the SessionStart hook. Do not edit: changes are overwritten.\n\n${project}\n`);

  const parts = [`# API test project\n${project}\n- Environment: ${describeEnvironment(root)}`, readContext(root, 'api-testing-standards.md')];
  const state = source === 'clear' ? '' : readState(root, input.session_id);
  // Progress of another session can be out of date, so it is only mentioned.
  if (state) parts.push(state);
  else if (readContext(root, 'execution-state.md')) parts.push('Progress of an earlier session is in .claude/context/execution-state.md. Read it only if the user continues that work.');

  return { output: context('SessionStart', parts.filter(Boolean).join('\n\n').slice(0, 9_500)), detail: { source } };
});
