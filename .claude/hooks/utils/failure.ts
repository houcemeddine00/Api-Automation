import { parseTestOutput, parseTypeErrors } from './quality-checks';

export type Category = 'environment' | 'dependency' | 'typescript' | 'lint' | 'test implementation' | 'API response' | 'authentication' | 'infrastructure' | 'file access' | 'command';

export interface Diagnosis {
  category: Category;
  advice: string;
}

/** The first match wins, so causes come before the symptoms that they produce. */
const RULES: [category: Category, pattern: RegExp, advice: string][] = [
  ['environment', /Invalid environment variables|\.env(\.example)? .*(missing|not found)/i, 'Compare the names: `cut -d= -f1 .env` and .env.example. Ask the user for missing values; do not invent them.'],
  ['dependency', /Cannot find (module|package) ['"](?!\.)|ERR_MODULE_NOT_FOUND|Could not resolve ['"](?!\.)|lockfile (had changes|is out)/i, 'Run `bun install`. Add a package only when the import is right and the user wants the dependency.'],
  ['dependency', /command not found|is not recognized as (an internal|the name)|executable not found|Script not found/i, 'The program or script is not available. Check `package.json` for the script name, and use `bun run` or `bunx` for local tools.'],
  ['infrastructure', /ECONNREFUSED|ECONNRESET|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|socket hang up|Timed out waiting .*(webServer|from config)|EADDRINUSE|port \d+ is already|\b50[234]\b|Unable to connect/i, 'The API was not reachable. Check that API_BASE_URL is right and port 3000 is free or has the current fake API. This is not a test failure.'],
  ['typescript', /error TS\d+:/, 'Fix the first error first: later ones often follow from it.'],
  ['authentication', /Login as \w+ failed|(Received|got|status):?\s*(401|403)\b/i, 'Check which role the client uses and the credentials in .env. If the expectation is wrong, prove it with permissions.ts or the specification.'],
  ['API response', /ZodError|unrecognized_keys|Unrecognized key|invalid_type|(Expected|Received):\s*[1-5]\d\d\b/, 'The API answered differently than expected. Read the `api-calls` attachment, then decide from the specification whether the API or the test is wrong. Do not change the expectation just to pass.'],
  ['test implementation', /\.spec\.ts:\d+|expect\(|Test timeout of|No tests found|duplicate test title/i, 'Run only this test with `bun run test --grep <ID>` and check its data and steps.'],
  ['lint', /\d+ problems? \(\d+ errors?|✖ \d+ problem/, 'Fix the reported lines. Do not switch the rule off.'],
  ['file access', /ENOENT|cannot find the (file|path)|os error [23]\b|EACCES|EPERM|EBUSY|No such file or directory|Permission denied|does not exist|has not been read|String to replace not found|modified since/i, 'Check the path with Glob, and read the file again before editing it.'],
];

export function diagnose(tool: string, error: string): Diagnosis {
  for (const [category, pattern, advice] of RULES) if (pattern.test(error)) return { category, advice };
  return { category: tool === 'Bash' || tool === 'PowerShell' ? 'command' : 'file access', advice: 'Read the message above and check the arguments before another try.' };
}

/** What failed, in one line, without the full output. */
export function summarize(error: string): string {
  const counts = parseTestOutput(error);
  if (counts && counts.failed > 0) return `${counts.failed} failed: ${counts.failedTitles.slice(0, 5).join('; ')}`;
  const types = parseTypeErrors(error);
  if (types[0]) return `${types.length} type error(s), first in ${types[0].file}:${types[0].line}`;
  const lines = error.split('\n').map((line) => line.trim()).filter((line) => line && !/^Exit code \d+$/.test(line));
  return (lines.find((line) => /error|fail|cannot|not found|denied/i.test(line)) ?? lines[0] ?? 'no message').slice(0, 200);
}
