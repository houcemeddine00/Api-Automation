import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { brokenLinks, reviewTestCases, wrongPercentages } from './deliverable-validator';
import type { RunEvent, SessionEvent } from './logging';

const isCode = (file: string) => /\.[cm]?ts$/.test(file) || /^(package\.json|tsconfig\.json|eslint\.config\.\w+)$/.test(file);
const needsTests = (file: string) => /^(src|tests|mock-api)\/.*\.ts$|^playwright\.config\.ts$/.test(file);

export interface Work {
  /** Files changed since the last successful verification, with the time of their last change. */
  changed: Map<string, number>;
  code: string[];
  runs: (RunEvent & { ts: number })[];
}

export function collectWork(events: SessionEvent[]): Work {
  const verified = events.findLastIndex((event) => event.type === 'verified');
  const changed = new Map<string, number>();
  for (const event of events.slice(verified + 1)) if (event.type === 'change') for (const file of event.files) changed.set(file, event.ts);
  return {
    changed,
    code: [...changed.keys()].filter(isCode),
    runs: events.filter((event): event is Extract<SessionEvent, { type: 'run' }> => event.type === 'run'),
  };
}

/** Sentences of the final message that state something as a fact. */
function statements(message: string): string[] {
  return message
    .replace(/```[\s\S]*?```/g, '')
    .split(/(?<=[.!?])\s+|\n/)
    .filter((sentence) => !/\?\s*$|\b(if|when|once|until|unless|should|would|could|will|must|whether|expect(ed)?|ensure|verify|make sure|not|never|no|cannot|without|before|earlier|previous(ly)?)\b|n't\b/i.test(sentence.replace(/`[^`]*`/g, '')));
}

const CLAIMS_PASS = /\b(all|every|\d+)\b[^.\n]{0,40}\b(tests?|specs?|suite)\b[^.\n]{0,20}\b(pass(ed|es|ing)?|green|succeed(ed)?)\b|\b(tests?|suite)\b[^.\n]{0,20}\b(now )?(pass(ed)?|(is|are) (green|passing))\b|\b\d+ passed\b/i;
/** "75 passed and 3 failed" reports a failure, it does not hide one. */
const REPORTS_FAILURE = /\b[1-9]\d* (\w+ )?fail(ed|ing|ures?)\b/i;
const CLAIMS_COVERAGE = /\b(100\s?%|full|complete)\b[^.\n]{0,30}\bcoverage\b|\bcoverage\b[^.\n]{0,20}\b(is|reached)\b[^.\n]{0,10}\b(100\s?%|full|complete)/i;
const ADMITS = /\b(not run|did ?n[o']t run|have ?n[o']t (been )?run|could ?n[o']t|cannot|unable|blocked|unverified|not verified|untested|not tested|still fail\w*|fail(s|ed|ing|ures?)?)\b/i;

export const admitsProblem = (message: string) => ADMITS.test(message);

/** A run without file arguments covers all specs. */
function covers(run: RunEvent, spec: string): boolean {
  const files = run.args.slice(1).filter((arg, i, all) => !arg.startsWith('-') && !/^(-g|--grep|--grep-invert|--reporter|--workers|-j|--project|--retries|--repeat-each)$/.test(all[i - 1] ?? ''));
  return files.length === 0 || files.some((file) => spec.includes(file.replaceAll('\\', '/').replace(/^\.\//, '').replace(/:\d+$/, '')));
}

/** Compares what was changed with what was run. */
export function reviewTestRuns({ changed, runs }: Work, message: string): string[] {
  const relevant = [...changed].filter(([file]) => needsTests(file));
  if (relevant.length === 0) return [];
  const since = Math.max(...relevant.map(([, ts]) => ts));
  const later = runs.filter((run) => run.kind === 'test' && run.ts >= since);
  const specs = relevant.map(([file]) => file).filter((file) => file.endsWith('.spec.ts'));
  const admitted = admitsProblem(message);
  const last = later.at(-1);

  if (!last) {
    if (admitted) return [];
    return [`No API tests ran after the last change to ${relevant.map(([file]) => file).slice(0, 5).join(', ')}. Run: bun run test${specs.length > 0 && specs.length === relevant.length ? ` ${specs.join(' ')}` : ''}`];
  }
  if (last.ok === false) return admitted ? [] : [`The last test run did not pass (${last.summary}).${last.failed.length > 0 ? ` Failed: ${last.failed.slice(0, 5).join('; ')}` : ''}`];
  if (last.ok === null) return ['The result of the last test run is not visible. Run the tests in the foreground, and keep the summary lines in the output.'];
  const missed = specs.filter((spec) => !later.some((run) => run.ok && covers(run, spec)));
  const findings = missed.length > 0 && !admitted ? [`These changed specs were not part of a passing run: ${missed.join(', ')}`] : [];
  if (/skipped/.test(last.summary) && !/skip/i.test(message)) findings.push(`The last run had skipped tests (${last.summary}). Name them and the reason in the answer.`);
  return findings;
}

/** Claims in the final message that nothing in this session supports. */
export function reviewClaims(root: string, { runs }: Work, message: string, isTestTask: boolean): string[] {
  const facts = statements(message);
  const findings: string[] = [];
  const tests = runs.filter((run) => run.kind === 'test' || run.kind === 'hooks-test');
  const pass = facts.find((sentence) => CLAIMS_PASS.test(sentence) && !REPORTS_FAILURE.test(sentence));
  if (isTestTask && pass && !tests.some((run) => run.ok)) findings.push(`The answer says "${pass.trim().slice(0, 100)}", but no passing test run was seen in this session. Run the tests or correct the answer.`);
  const coverage = facts.find((sentence) => CLAIMS_COVERAGE.test(sentence) && !/\d+\s*(\/|of|out of)\s*\d+/.test(sentence));
  if (isTestTask && coverage) findings.push(`The answer claims "${coverage.trim().slice(0, 100)}". Give the evidence: which requirements or endpoints, counted against which list.`);

  // "Created `docs/report.md`" must be true.
  const missing = facts
    .filter((sentence) => /\b(created|wrote|written|saved|generated|added|updated)\b/i.test(sentence))
    .flatMap((sentence) => [...sentence.matchAll(/`((?:[\w.-]+\/)+[\w.-]+\.(?:md|ts|json|csv|xlsx|ya?ml|html|mjs))`/g)].map(([, path = '']) => path))
    .filter((path) => !existsSync(join(root, path)));
  if (missing.length > 0) findings.push(`The answer names files that do not exist: ${[...new Set(missing)].join(', ')}`);
  const wrong = wrongPercentages(message);
  if (wrong.length > 0) findings.push(`Percentages that do not match their fraction: ${wrong.join(', ')}`);
  return findings;
}

/** Checks the documents that this work changed. Files that hold no test cases only get the link check. */
export function reviewDocuments(root: string, { changed }: Work): string[] {
  return [...changed.keys()]
    .filter((file) => file.endsWith('.md') && !file.startsWith('.claude/') && existsSync(join(root, file)))
    .flatMap((file) => {
      const content = readFileSync(join(root, file), 'utf8');
      const links = brokenLinks(root, file, content);
      return [...reviewTestCases(root, content).problems.map((problem) => `${file}: ${problem}`), ...(links.length > 0 ? [`${file} links to missing files: ${links.slice(0, 5).join(', ')}`] : [])];
    });
}
