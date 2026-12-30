import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { listFiles } from './file-validator';
import { endpoints, findDocuments } from './project-context';
import { classifyUrl, findSecrets } from './security-checks';

export interface Review {
  /** Reasons to send the work back. */
  problems: string[];
  /** For the reader to judge. Never blocks. */
  notes: string[];
}

export type Specialist = 'test-case-generator' | 'security' | 'reviewer';

type Row = Record<string, string>;

const REQUIREMENT = /\b(?:BR|REQ|FR|NFR|US|AC|SRS|BRD)[-_ ]?\d+(?:\.\d+)*\b/gi;
const STATUS = /(?<![\d.])[1-5]\d\d(?![\d.])/;
const list = (items: string[], max = 8) => items.slice(0, max).join(', ') + (items.length > max ? ` and ${items.length - max} more` : '');
const normalId = (id: string) => id.toUpperCase().replace(/[_ ]/g, '-');

/** Every Markdown table, each row as an object with lower-case column names. */
function tables(markdown: string): { header: string[]; rows: Row[] }[] {
  const cells = (line: string) => line.trim().replace(/^\||(?<!\\)\|$/g, '').split(/(?<!\\)\|/).map((cell) => cell.replace(/[*`]/g, '').trim());
  const result: { header: string[]; rows: Row[] }[] = [];
  let current: { header: string[]; rows: Row[] } | undefined;
  for (const line of markdown.split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) current = undefined;
    else if (!current) {
      current = { header: cells(line).map((name) => name.toLowerCase()), rows: [] };
      result.push(current);
    } else if (!/^[\s|:-]+$/.test(line)) {
      const { header, rows } = current;
      const values = cells(line);
      rows.push(Object.fromEntries(header.map((name, i) => [name, values[i] ?? ''])));
    }
  }
  return result;
}

const column = (row: Row, pattern: RegExp) => Object.entries(row).filter(([name]) => pattern.test(name)).map(([, value]) => value).join(' ').trim();

/** Test cases written as table rows, or as one field/value table per case. */
export function testCases(markdown: string): Row[] {
  return tables(markdown).flatMap(({ header, rows }) => {
    if (header[0] === 'field') {
      const row = Object.fromEntries(rows.map((item) => [(item.field ?? '').toLowerCase(), Object.values(item)[1] ?? '']));
      return column(row, /^(test ?case )?id$/) ? [row] : [];
    }
    return header.some((name) => /^((test ?case|tc) ?)?id$/.test(name)) && header.some((name) => name.includes('expected')) ? rows : [];
  });
}

const caseId = (row: Row) => column(row, /^((test ?case|tc) ?)?id$/);

/** Checks IDs, traceability and expected results of a test case document. Empty when it has no test cases. */
export function reviewTestCases(root: string, markdown: string): Review & { cases: Row[] } {
  const cases = testCases(markdown);
  const problems: string[] = [];
  const notes: string[] = [];
  const failing = (test: (row: Row) => boolean) => cases.filter(test).map((row) => caseId(row) || '(no ID)');
  const report = (ids: string[], message: string) => {
    if (ids.length > 0) problems.push(`${message}: ${list(ids)}`);
  };

  const ids = cases.map(caseId);
  report([...new Set(ids.filter((id, i) => id && ids.indexOf(id) !== i))], 'Duplicate test case IDs');
  report(failing((row) => !caseId(row)), 'Test cases without an ID');
  report(failing((row) => !/[a-z]+[-_ ]?\d/i.test(column(row, /requirement|brd|traceab|^req/)) && Object.values(row).join(' ').search(REQUIREMENT) < 0), 'Test cases without a requirement ID');
  const unclear = (row: Row) => /needs clarification/i.test(Object.values(row).join(' '));
  report(failing((row) => !unclear(row) && !STATUS.test(column(row, /expected|status/))), 'Test cases without an expected HTTP status code');

  const documents = findDocuments(root).filter((path) => /\.(md|csv)$/i.test(path));
  const known = new Set(documents.flatMap((path) => (readFileSync(join(root, path), 'utf8').match(REQUIREMENT) ?? []).map(normalId)));
  if (known.size > 0 && cases.length > 0) {
    const used = new Set(cases.flatMap((row) => (Object.values(row).join(' ').match(REQUIREMENT) ?? []).map(normalId)));
    report([...used].filter((id) => !known.has(id)), `Requirement IDs that are not in ${documents.join(', ')}`);
    const untested = [...known].filter((id) => !used.has(id));
    if (untested.length > 0) notes.push(`Requirements without a test case: ${list(untested)}`);
  }
  return { cases, problems, notes };
}

/** Local files that a document links to as evidence, but that do not exist. */
export function brokenLinks(root: string, path: string, markdown: string): string[] {
  return [...markdown.matchAll(/\]\(([^)#\s]+)[^)]*\)/g)]
    .map(([, target = '']) => target)
    .filter((target) => !/^[a-z]+:/i.test(target) && !existsSync(resolve(root, dirname(path), decodeURI(target))));
}

/** Percentages written as `75% (3/4)` that do not match their fraction. */
export function wrongPercentages(text: string): string[] {
  return [...text.matchAll(/(\d+(?:\.\d+)?)\s?%\s*\((\d+)\s*(?:\/|of)\s*(\d+)\)/g)]
    .filter(([, percent, part, total]) => Math.abs((100 * Number(part)) / Number(total) - Number(percent)) > 0.51)
    .map(([all]) => all);
}

function reviewGenerated(root: string, text: string): Review {
  const { cases, problems, notes } = reviewTestCases(root, text);
  if (cases.length === 0) return { problems: ['No test case table found. It needs at least the columns ID, Requirement, Endpoint and Expected.'], notes };

  const endpointOf = (row: Row) => /\b(GET|POST|PUT|PATCH|DELETE)\b[\s|]*(\/[\w/{}:.-]*)/.exec(`${column(row, /method/)} ${column(row, /endpoint|path|url/)} ${Object.values(row).join(' ')}`);
  const noEndpoint = cases.filter((row) => !endpointOf(row)).map(caseId);
  if (noEndpoint.length > 0) problems.push(`Test cases without a method and path: ${list(noEndpoint)}`);

  const expected = cases.map((row) => ({ id: caseId(row), result: column(row, /expected|assert/), all: Object.values(row).join(' ') }));
  if (!expected.some(({ result }) => /(?<!\d)2\d\d(?!\d)/.test(result))) problems.push('No positive scenario (an expected 2xx status).');
  if (!expected.some(({ result }) => /(?<!\d)4\d\d(?!\d)/.test(result))) problems.push('No negative scenario (an expected 4xx status).');
  if (!expected.some(({ all }) => /\b(edge|boundar\w*|min(imum)?|max(imum)?|limit|empty|zero|length|longest|shortest|exactly|duplicate|concurrent|unicode)\b/i.test(all))) problems.push('No edge case, such as a boundary value, an empty value or a duplicate.');
  const statusOnly = expected.filter(({ result }) => STATUS.test(result) && result.replace(/\d{3}|[^a-z]|ok|created|bad request|no content/gi, '').length < 4 && !/204/.test(result)).map(({ id }) => id);
  if (statusOnly.length > 0) problems.push(`Test cases that check only the status, not the response: ${list(statusOnly)}`);

  const shape = (path: string) => path.replace(/\{\w+\}|:\w+/g, '{}').replace(/^\/api(?=\/)/, '');
  const covered = new Set(cases.flatMap((row) => { const found = endpointOf(row); return found ? [`${found[1]} ${shape(found[2] ?? '')}`] : []; }));
  const uncovered = endpoints(root).filter(({ method, path }) => !covered.has(`${method} ${shape(path)}`)).map(({ method, path }) => `${method} ${path}`);
  if (uncovered.length > 0) notes.push(`Endpoints in src/clients without a test case: ${list(uncovered)}`);
  const assumptions = text.split(/\r?\n/).filter((line) => /\b(assum(e|ed|ing|ption)s?|presumably|probably|should be fine)\b/i.test(line) && !/no assumptions|\bQ-?\d+|needs clarification|\?/i.test(line));
  if (assumptions.length > 0) problems.push(`Assumptions without a source or an open question: "${assumptions.slice(0, 3).map((line) => line.trim().slice(0, 100)).join('", "')}"`);
  return { problems, notes };
}

function reviewSecurity(text: string): Review {
  const problems: string[] = [];
  const evidence = /\b(evidence|request|response|status|returned|reproduc\w*|proof|poc|curl)\b|[\w/.-]+\.\w{2,4}:\d+|\b[1-5]\d\d\b/i;
  // A finding is a table row or a heading with a severity, followed by its text.
  const sections = text.split(/\n(?=#{2,6} |\s*(?:[-*]|\d+\.) \*\*)/);
  const isFinding = (part: string) => /\b(critical|high|medium|low)\b/i.test(part.split('\n')[0] ?? '') || /^\s*[-*]?\s*\**severity\**\s*:/im.test(part);
  const unproven = sections.filter((part) => isFinding(part) && !part.includes('|') && !evidence.test(part)).map((part) => (part.split('\n')[0] ?? '').replace(/^[#\s*-]+/, '').slice(0, 80));
  for (const { header, rows } of tables(text)) {
    if (!header.some((name) => /severity|risk/.test(name)) || !header.some((name) => /finding|issue|vulnerab|title|description/.test(name))) continue;
    for (const row of rows) if (!evidence.test(Object.values(row).join(' '))) unproven.push(Object.values(row).join(' ').slice(0, 80));
  }
  if (unproven.length > 0) problems.push(`Findings without evidence (request, response or file and line): "${unproven.slice(0, 5).join('", "')}"`);
  if (sections.every((part) => !isFinding(part)) && !/\bno (\w+ )?(findings|vulnerabilities|issues)\b/i.test(text) && !tables(text).some(({ header }) => header.some((name) => /severity|risk/.test(name)))) {
    problems.push('No findings with a severity, and no statement that nothing was found.');
  }

  const tested = text.split(/\r?\n/).filter((line) => /\b(curl|sent|request(ed)?|tested|target|scanned|GET|POST|PUT|PATCH|DELETE)\b/.test(line));
  const urls = [...new Set(tested.flatMap((line) => line.match(/https?:\/\/[^\s"'`)|>\]]+/g) ?? []))];
  const outside = urls.filter((url) => classifyUrl(url) === 'production');
  if (outside.length > 0) problems.push(`Production is outside the authorized scope: ${list(outside.map((url) => new URL(url).host))}`);
  const unknown = urls.filter((url) => classifyUrl(url) === 'unknown' && !/owasp|cwe\.mitre|nist\.gov|rfc-editor|ietf|mozilla/.test(url));
  return { problems, notes: unknown.length > 0 ? [`Confirm that these hosts were authorized: ${list(unknown.map((url) => new URL(url).host))}`] : [] };
}

function reviewReport(root: string, text: string, files: string[]): Review {
  const problems: string[] = [];
  const notes: string[] = [];
  const folder = files.map((file) => /^(api-testcase-review(?:-\d+)?)\//.exec(file)?.[1]).find(Boolean);
  const checker = join(root, '.claude/skills/api-testcase-review/scripts/check-review.mjs');
  if (folder && existsSync(checker)) {
    const reviewed = join(root, folder, '04-existing-testcase-review.md');
    const count = existsSync(reviewed) ? tables(readFileSync(reviewed, 'utf8')).filter(({ header }) => header.includes('classification')).flatMap(({ rows }) => rows).length : 0;
    const result = spawnSync(process.execPath, ['--no-env-file', checker, join(root, folder), '--cases', String(count)], { encoding: 'utf8', timeout: 15_000 });
    if (result.status !== 0) problems.push(`check-review.mjs reports errors in ${folder}/:\n${result.stderr.trim().split('\n').slice(0, 12).join('\n')}`);
    else notes.push(`check-review.mjs is OK for ${folder}/ with ${count} reviewed cases. Compare that number with the source.`);
  } else if (files.length > 0) {
    // The project's own checker already covers IDs. Other reviewers get the general checks.
    const gaps = tables(text).filter(({ header }) => header.some((name) => /missing|gap/.test(name))).flatMap(({ rows }) => rows);
    const unsourced = gaps.filter((row) => Object.values(row).join(' ').search(REQUIREMENT) < 0).length;
    if (unsourced > 0) problems.push(`${unsourced} missing scenario(s) name no requirement ID.`);

    const sources = listFiles(root, '.', /\.(md|csv|spec\.ts)$/).filter((path) => !files.includes(path) && !path.startsWith('.claude/') && !/^(api-)?test-?case-review/.test(path));
    const known = sources.map((path) => readFileSync(join(root, path), 'utf8')).join('\n');
    const cited = [...new Set(text.match(/\bTC[-_]?\d+\b/g) ?? [])];
    const invented = cited.filter((id) => !known.includes(id));
    if (cited.length > 0 && invented.length === cited.length) notes.push('The cited test case IDs were not found in a text file of the project. The source may be a spreadsheet.');
    else if (invented.length > 0) problems.push(`Findings cite test cases that do not exist: ${list(invented)}`);
  }
  const wrong = wrongPercentages(text);
  if (wrong.length > 0) problems.push(`Percentages that do not match their fraction: ${list(wrong)}`);
  return { problems, notes };
}

/** The kind of work, from the agent's name or else from the task it was given. */
export function specialistOf(agentType: string, task: string): Specialist | undefined {
  const review = /review|audit/i;
  const cases = /test[- ]?cases?/i;
  if (agentType && !/^(general-purpose|claude|fork)$/.test(agentType)) {
    if (/security|pentest|owasp/i.test(agentType)) return 'security';
    if (/test-?case/i.test(agentType)) return review.test(agentType) ? 'reviewer' : 'test-case-generator';
    return undefined;
  }
  const head = task.slice(0, 600);
  if (cases.test(head) && /\b(review|audit)\b/i.test(head)) return 'reviewer';
  if (/\b(generate|write|create|design|produce)\b[^.\n]{0,60}\btest[- ]?cases?\b/i.test(head) && /\b(api|endpoint|brd)\b/i.test(head)) return 'test-case-generator';
  if (/\b(security|penetration|owasp)\b[^.\n]{0,40}\b(test|scan|audit|assess|review)/i.test(head) && /\bapi|endpoint/i.test(head)) return 'security';
  return undefined;
}

/** `files` are the ones that the agent wrote, relative to the project. */
export function reviewDeliverable(root: string, kind: Specialist, message: string, files: string[]): Review {
  const missing = files.filter((file) => !existsSync(join(root, file)));
  const readable = files.filter((file) => !missing.includes(file) && /\.(md|csv|txt|json)$/.test(file));
  const contents = readable.map((file) => ({ file, text: readFileSync(join(root, file), 'utf8') }));
  const text = [message, ...contents.map((item) => item.text)].join('\n\n');

  const review = kind === 'security' ? reviewSecurity(text) : kind === 'reviewer' ? reviewReport(root, text, files) : reviewGenerated(root, text);
  const secrets = findSecrets(text);
  if (secrets.length > 0) review.problems.push(`The output contains a ${secrets.join(' and a ')}. Replace it with <REDACTED>.`);
  for (const { file, text: content } of contents) {
    const broken = brokenLinks(root, file, content);
    if (broken.length > 0) review.problems.push(`${file} links to missing files: ${list(broken)}`);
  }
  if (message.trim() === '' && files.length === 0) review.problems.push('The agent returned nothing.');
  return review;
}
