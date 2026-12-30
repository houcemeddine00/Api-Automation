// PreToolUse hook: api-testcase-reviewer may write only inside <project>/api-testcase-review[-N]/.
import { relative, resolve } from 'node:path';

let input = '';
for await (const chunk of process.stdin) input += chunk;
const { tool_input, cwd } = JSON.parse(input);

const root = process.env.CLAUDE_PROJECT_DIR ?? cwd;
const target = relative(root, resolve(cwd ?? root, tool_input.file_path)).replaceAll('\\', '/');

if (!/^api-testcase-review(-\d+)?\//.test(target)) {
  console.error(`Blocked: ${target} is outside api-testcase-review/. Source files must stay unchanged.`);
  process.exit(2);
}
