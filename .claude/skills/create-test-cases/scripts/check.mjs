// Checks requirements.md, test-cases.md and source.txt, then writes test-cases.csv.
// Usage: node check.mjs <output folder>
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) { console.error('Usage: node check.mjs <output folder>'); process.exit(2); }
const errors = [];
const read = (name) => {
  const file = path.join(dir, name);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  errors.push(`${name} is missing`);
  return '';
};

const splitRow = (line) => line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '')
  .split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, '|').trim());
// Every Markdown table as { header, rows }.
function tables(text) {
  const found = [];
  let current = null;
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (!line.trim().startsWith('|')) { current = null; return; }
    if (/^\s*\|[\s:|-]+$/.test(line)) return;
    if (!current && /^\s*\|[\s:|-]+$/.test(lines[i + 1] ?? '')) {
      current = { header: splitRow(line), rows: [] };
      found.push(current);
    } else if (current) current.rows.push({ line: i + 1, cells: splitRow(line) });
  });
  return found;
}
// Rows of all tables with these columns, as objects.
function rowsOf(all, columns, name) {
  const matching = all.filter((t) => columns.every((c) => t.header.includes(c)));
  if (!matching.length) errors.push(`${name}: no table with the columns ${columns.join(' | ')}`);
  return matching.flatMap((t) => t.rows.flatMap(({ line, cells }) => {
    if (cells.length !== t.header.length) {
      errors.push(`${name}: line ${line} has ${cells.length} cells, expected ${t.header.length} (write a pipe inside a cell as \\|)`);
      return [];
    }
    return [Object.fromEntries(t.header.map((h, i) => [h, cells[i]]))];
  }));
}
const unique = (items, what) => {
  const seen = new Set();
  for (const item of items) {
    if (!item) errors.push(`${what}: empty ID`);
    else if (seen.has(item)) errors.push(`${what}: duplicate ID ${item}`);
    seen.add(item);
  }
  return seen;
};
const ids = (cell) => cell.split(/<br>|[,;]/).map((s) => s.trim()).filter(Boolean);

const mainCategories = ['Happy', 'Negative', 'Boundary', 'Edge', 'Security'];
const categories = [...mainCategories, 'Performance', 'Usability', 'Accessibility', 'Compatibility',
  'Localization', 'Integration', 'Data integrity', 'Compliance'];
const columns = ['ID', 'Title', 'Category', 'Technique', 'Priority', 'Role', 'Preconditions', 'Test data',
  'Test steps', 'Expected results', 'BRD confirmation number', 'Status'];

const requirementTables = tables(read('requirements.md'));
const caseTables = tables(read('test-cases.md'));
const source = read('source.txt');
const requirements = rowsOf(requirementTables, ['Req ID', 'Requirement', 'Quote', 'Location'], 'requirements.md');
const questions = rowsOf(requirementTables, ['Q ID', 'Question'], 'requirements.md');
const coverage = rowsOf(requirementTables, ['Req ID', ...mainCategories, 'Other', 'Gaps'], 'requirements.md');
const cases = rowsOf(caseTables, columns, 'test-cases.md');
const reqIds = unique(requirements.map((r) => r['Req ID']), 'Requirements');
const questionIds = unique(questions.map((q) => q['Q ID']), 'Questions');
const caseIds = unique(cases.map((c) => c.ID), 'Test cases');
const caseById = new Map(cases.map((c) => [c.ID, c]));

// Quotes are compared without spacing, Markdown marks and quote style.
const plain = (s) => s.normalize('NFKC').replace(/<br>/g, ' ').replace(/["'“”‘’`*_|\\]/g, '').replace(/\s+/g, '').toLowerCase();
const plainSource = plain(source);
for (const r of requirements) {
  if (/^Answer from the user/i.test(r.Location)) continue;
  const parts = r.Quote.split(/\s*(?:\.\.\.|…)\s*/).map(plain).filter(Boolean);
  if (!parts.length) errors.push(`${r['Req ID']}: no quote`);
  else if (parts.some((p) => !plainSource.includes(p))) errors.push(`${r['Req ID']}: quote not found in source.txt`);
}

// UNDEFINED Q4, or UNDEFINED Q4, Q7 and Q8
const undefinedPart = /UNDEFINED(?:\s+(Q\d+(?:(?:\s*,\s*|\s*\/\s*|\s+and\s+)Q\d+)*))?/g;
const questionsOf = (c) => new Set([...c['Expected results'].matchAll(undefinedPart)].flatMap((m) => m[1]?.match(/Q\d+/g) ?? []));
const seenContent = new Map();
for (const c of cases) {
  for (const column of columns) if (!c[column]) errors.push(`${c.ID}: "${column}" is empty`);
  if (!categories.includes(c.Category)) errors.push(`${c.ID}: unknown category "${c.Category}"`);
  if (!/^TC-[A-Z0-9]+-\d+$/.test(c.ID)) errors.push(`${c.ID}: ID must look like TC-AREA-001`);
  if (!/^P[1-4]$/.test(c.Priority)) errors.push(`${c.ID}: Priority must be P1 to P4`);
  if (c.Status !== 'Pending') errors.push(`${c.ID}: Status must be Pending`);
  const cited = ids(c['BRD confirmation number']);
  for (const id of cited) if (!reqIds.has(id)) errors.push(`${c.ID}: "${id}" is not in the Requirements table`);
  const expected = c['Expected results'];
  for (const [, list] of expected.matchAll(undefinedPart)) {
    if (!list) errors.push(`${c.ID}: UNDEFINED needs a question number`);
    for (const question of list?.match(/Q\d+/g) ?? []) if (!questionIds.has(question)) errors.push(`${c.ID}: ${question} is not in the Questions table`);
  }
  const vague = expected.match(/works? (?:correctly|fine|properly)|as expected|\bassumed\b/i);
  if (vague) errors.push(`${c.ID}: "${vague[0]}" in Expected results; state the result or a question`);
  const content = ['Role', 'Preconditions', 'Test data', 'Test steps'].map((k) => c[k].toLowerCase()).join('|');
  if (seenContent.has(content)) errors.push(`${c.ID}: same role, data and steps as ${seenContent.get(content)}`);
  seenContent.set(content, c.ID);
}

const coveredReqs = unique(coverage.map((r) => r['Req ID']), 'Coverage');
for (const id of reqIds) if (!coveredReqs.has(id)) errors.push(`Coverage: no row for ${id}`);
for (const id of coveredReqs) if (!reqIds.has(id)) errors.push(`Coverage: unknown requirement ${id}`);
const listed = new Set();
let withCases = 0;
for (const row of coverage) {
  const req = row['Req ID'];
  let count = 0;
  if (mainCategories.some((column) => row[column] === '-') && /^(?:-|n\/a.*|not applicable.*)?$/i.test(row.Gaps)) {
    errors.push(`Coverage ${req}: Gaps must say why a category has no case`);
  }
  for (const column of [...mainCategories, 'Other']) {
    const cell = row[column];
    if (cell === '-') continue;
    if (!cell) { errors.push(`Coverage ${req}/${column}: give case IDs or "-"`); continue; }
    for (const id of ids(cell)) {
      const c = caseById.get(id);
      if (!c) { errors.push(`Coverage ${req}/${column}: unknown case ${id}`); continue; }
      const expectedColumn = mainCategories.includes(c.Category) ? c.Category : 'Other';
      if (expectedColumn !== column) errors.push(`Coverage ${req}/${column}: ${id} has category ${c.Category}`);
      if (!ids(c['BRD confirmation number']).includes(req)) errors.push(`Coverage ${req}: ${id} does not cite ${req}`);
      listed.add(`${req}/${id}`);
      count++;
    }
  }
  if (count) withCases++;
}
for (const c of cases) for (const req of ids(c['BRD confirmation number'])) {
  if (reqIds.has(req) && !listed.has(`${req}/${c.ID}`)) errors.push(`Coverage ${req}: ${c.ID} cites it but is not listed`);
}

if (errors.length) {
  console.log(`${errors.length} error(s):`);
  for (const e of errors) console.log(`- ${e}`);
  process.exit(1);
}

// The leading apostrophe stops Excel from running a test value such as =1+1 as a formula.
const csvCell = (value) => {
  const text = value.replace(/<br\s*\/?>/gi, '\n');
  return `"${(/^[=+\-@\t]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
};
const header = caseTables.find((t) => columns.every((c) => t.header.includes(c))).header;
const csv = [header, ...cases.map((c) => header.map((h) => c[h] ?? ''))].map((r) => r.map(csvCell).join(',')).join('\r\n');
fs.writeFileSync(path.join(dir, 'test-cases.csv'), `\uFEFF${csv}\r\n`);

const withQuestion = cases.filter((c) => questionsOf(c).size);
// Blocked: no line of the expected result is certain.
const blocked = withQuestion.filter((c) => c['Expected results'].split(/<br\s*\/?>/i).every((l) => /^\s*(?:\d+\.\s*)?UNDEFINED/.test(l)));
console.log('All checks passed. Wrote test-cases.csv.');
console.log(`Cases: ${cases.length}. Blocked by a question: ${blocked.length}. Testable, with a detail open: ${withQuestion.length - blocked.length}`);
for (const category of categories) {
  const n = cases.filter((c) => c.Category === category).length;
  if (n) console.log(`  ${category}: ${n}`);
}
console.log(`Requirements with at least one case: ${withCases}/${reqIds.size}`);
for (const row of coverage) {
  if ([...mainCategories, 'Other'].every((c) => row[c] === '-')) console.log(`  No case: ${row['Req ID']}`);
}
const waiting = [...questionIds].map((q) => [q, cases.filter((c) => questionsOf(c).has(q)).length])
  .filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
if (waiting.length) console.log(`Cases per open question: ${waiting.map(([q, n]) => `${q}=${n}`).join(', ')}`);
const reasons = new Map();
for (const row of coverage) if (row.Gaps !== '-') reasons.set(row.Gaps, [...(reasons.get(row.Gaps) ?? []), row['Req ID']]);
for (const [text, reqs] of reasons) if (reqs.length > 2) console.log(`WARNING: same Gaps text for ${reqs.join(', ')}: "${text}"`);
