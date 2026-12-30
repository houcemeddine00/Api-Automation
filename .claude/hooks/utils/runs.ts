import { statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { detectRuns, type Options } from './command-validator';
import { listFiles } from './file-validator';
import type { RunEvent } from './logging';
import { describeCounts, parseTestOutput, parseTypeErrors } from './quality-checks';

/** The checks that a command ran, with the results that its output proves. */
export function readRuns(command: string, options: Options, output: string, succeeded: boolean): RunEvent[] {
  return detectRuns(command, options).map(({ kind, args, masked }) => {
    const event = { type: 'run' as const, kind, args: args.slice(0, 20), failed: [] as string[] };
    if (kind === 'test') {
      const counts = parseTestOutput(output);
      if (counts) {
        const ok = counts.failed === 0 && counts.didNotRun === 0 && counts.passed + counts.flaky > 0 && (succeeded || masked);
        return { ...event, ok, summary: describeCounts(counts), failed: counts.failedTitles };
      }
    }
    const hookTests = kind === 'hooks-test' ? /^\s*(\d+) pass\s+(\d+) fail\b/m.exec(output) : undefined;
    if (hookTests) return { ...event, ok: hookTests[2] === '0', summary: `${hookTests[1]} passed, ${hookTests[2]} failed` };
    const typeErrors = kind === 'typecheck' ? parseTypeErrors(output).length : 0;
    const ok = typeErrors > 0 ? false : masked ? null : succeeded;
    return { ...event, ok, summary: ok === null ? 'result not visible' : ok ? 'succeeded' : typeErrors > 0 ? `${typeErrors} errors` : 'failed' };
  });
}

/**
 * Code files that a shell command changed. The date alone is not enough, because another session may work in the
 * same folder at the same time, so the command must also name the file or its folder.
 */
export function changedDuring(root: string, durationMs: number, command: string): string[] {
  const since = Date.now() - durationMs - 1500;
  const line = command.replaceAll('\\', '/');
  const isNamed = (file: string) => line.includes(basename(file)) || line.includes(`${dirname(file)}/`);
  return ['src', 'tests', 'mock-api', '.claude/hooks'].flatMap((folder) => listFiles(root, folder, /\.ts$/)).filter((file) => {
    if (!isNamed(file)) return false;
    try {
      return statSync(join(root, file)).mtimeMs > since;
    } catch {
      return false;
    }
  });
}
