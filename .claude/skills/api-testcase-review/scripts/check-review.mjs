// Checks the review reports against each other and calculates every score from their tables.
// Usage: bun check-review.mjs <report-folder> --cases <number of test cases in the source>
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const FILES = [
  '01-brd-analysis.md',
  '02-api-endpoint-inventory.md',
  '03-requirement-api-mapping.md',
  '04-existing-testcase-review.md',
  '05-missing-api-testcases.md',
  '06-corrected-testcases.md',
  '07-automation-readiness.md',
  '08-coverage-report.md',
  '09-final-review-summary.md',
];
const DIMENSIONS = ['Functional', 'Negative', 'Edge', 'Security', 'Authorization', 'Integration', 'Performance'];
const CLASSES = ['VALID', 'PARTIALLY VALID', 'INCORRECT', 'DUPLICATED', 'INCOMPLETE', 'NOT TRACEABLE'];
const TO_CORRECT = ['PARTIALLY VALID', 'INCORRECT', 'INCOMPLETE'];
const READINESS = ['READY', 'READY WITH MODIFICATIONS', 'BLOCKED', 'NOT AUTOMATABLE'];
const FIELDS = [
  'Test Case ID', 'Requirement ID', 'Endpoint', 'HTTP Method', 'Test Case Title', 'Test Type', 'Priority',
  'Preconditions', 'Headers', 'Test Data', 'Test Steps', 'Expected Status Code', 'Expected Response',
  'Additional Assertions', 'Automation Notes',
];

const [dir, flag, count] = process.argv.slice(2);
const sourceCases = Number(count);
if (!dir || flag !== '--cases' || !Number.isInteger(sourceCases)) {
  console.error('Usage: check-review.mjs <report-folder> --cases <number>');
  process.exit(2);
}

const errors = [];
const check = (ok, message) => {
  if (!ok) errors.push(message);
};

const text = FILES.map((file) => {
  const path = join(dir, file);
  check(existsSync(path), `${file}: missing`);
  return existsSync(path) ? readFileSync(path, 'utf8').replaceAll('\r', '') : '';
});

const clean = (cell) => cell.replace(/[*`]/g, '').replaceAll('\\|', '|').trim();
const cells = (line) => line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '').split(/(?<!\\)\|/).map(clean);

/** Returns every Markdown table as { header, rows }, with each row as an array of cells. */
function tables(markdown) {
  const result = [];
  let current;
  for (const line of markdown.split('\n')) {
    if (!line.trim().startsWith('|')) current = undefined;
    else if (!current) result.push((current = { header: cells(line), rows: [] }));
    else if (!/^[\s|:-]+$/.test(line)) current.rows.push(cells(line));
  }
  return result;
}

/** Returns the rows, as objects, of all the tables in a report that have the given columns. */
function rows(index, columns) {
  const found = tables(text[index]).filter(({ header }) => columns.every((name) => header.includes(name)));
  check(found.length > 0, `${FILES[index]}: no table with columns ${columns.join(', ')}`);
  return found.flatMap(({ header, rows: body }) =>
    body.map((row) => Object.fromEntries(header.map((name, i) => [name, row[i] ?? '']))),
  );
}

/** Returns the field/value tables of reports 05 and 06. */
function caseDetails(index) {
  return tables(text[index])
    .filter(({ header }) => header[0] === 'Field')
    .map(({ rows: body }) => {
      const details = Object.fromEntries(body.map(([name, ...value]) => [name, value.join(' | ')]));
      const id = details['Test Case ID'] ?? '(no ID)';
      for (const field of FIELDS) check(details[field], `${FILES[index]}: ${id} has no "${field}"`);
      return { id, unclear: Object.values(details).some((value) => value.includes('NEEDS CLARIFICATION')) };
    });
}

const ids = (cell) => cell.split(/[,;]|<br\s*\/?>/).map((id) => id.trim()).filter((id) => id && id !== '-');
const oneOf = (value, allowed, where) => check(allowed.includes(value), `${where}: "${value}" is not one of ${allowed.join(', ')}`);
function unique(list, where) {
  const seen = new Set();
  for (const id of list) {
    check(!seen.has(id), `${where}: ${id} appears twice`);
    seen.add(id);
  }
  return seen;
}

const requirements = rows(0, ['Requirement ID', 'Applicable', 'Source']);
const endpoints = rows(1, ['Endpoint', 'Requirement IDs', 'Existing Test Cases', 'Source']);
const matrix = rows(2, ['BRD Requirement ID', 'Endpoint', 'Existing Test Cases', 'Coverage', 'Missing Scenarios']);
const reviews = rows(3, ['Test Case ID', 'Requirement ID', 'Classification', 'Severity', 'Findings', 'Source']);
const added = caseDetails(4);
const corrected = caseDetails(5);
const readiness = rows(6, ['Test Case ID', 'Origin', 'Readiness', 'Reason']);
const scenarios = rows(7, ['Scenario ID', 'Dimension', 'Requirement ID', 'Status', 'Test Cases', 'Gap Closed By']);

const requirementIds = unique(requirements.map((row) => row['Requirement ID']), FILES[0]);
const matrixIds = unique(matrix.map((row) => row['BRD Requirement ID']), FILES[2]);
const reviewIds = unique(reviews.map((row) => row['Test Case ID']), FILES[3]);
const addedIds = unique(added.map(({ id }) => id), FILES[4]);
const correctedIds = unique(corrected.map(({ id }) => id), FILES[5]);
const readinessIds = unique(readiness.map((row) => row['Test Case ID']), FILES[6]);
unique(scenarios.map((row) => row['Scenario ID']), FILES[7]);
unique(endpoints.map((row) => row.Endpoint), FILES[1]);

const applicable = new Set();
for (const row of requirements) {
  const id = row['Requirement ID'];
  oneOf(row.Applicable, ['YES', 'NO'], `${FILES[0]}: ${id}`);
  if (row.Applicable === 'YES') applicable.add(id);
  check(row.Source, `${FILES[0]}: ${id} has no source`);
  check(matrixIds.has(id), `${FILES[2]}: ${id} is not in the matrix`);
}
for (const { Endpoint } of endpoints) check(text[2].includes(Endpoint), `${FILES[2]}: ${Endpoint} is not mentioned`);

check(reviewIds.size === sourceCases, `${FILES[3]}: ${reviewIds.size} cases reviewed, the source has ${sourceCases}`);
const classOf = new Map();
for (const row of reviews) {
  const id = row['Test Case ID'];
  classOf.set(id, row.Classification);
  oneOf(row.Classification, CLASSES, `${FILES[3]}: ${id}`);
  oneOf(row.Severity, row.Classification === 'VALID' ? ['-'] : ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'], `${FILES[3]}: ${id} severity`);
  check(row.Source, `${FILES[3]}: ${id} has no source`);
  check(
    TO_CORRECT.includes(row.Classification) === correctedIds.has(id),
    `${FILES[5]}: ${id} is ${row.Classification} but ${correctedIds.has(id) ? 'has' : 'has no'} corrected version`,
  );
}

const isValid = (id) => classOf.get(id) === 'VALID';
const isGapClosed = (id) => addedIds.has(id) || correctedIds.has(id) || /^Q-\d+$/.test(id);
const openScenarios = new Map();
const scenarioRequirements = new Set();
for (const row of scenarios) {
  const where = `${FILES[7]}: ${row['Scenario ID']}`;
  oneOf(row.Dimension, DIMENSIONS, where);
  oneOf(row.Status, ['COVERED', 'PARTIAL', 'MISSING'], where);
  for (const id of ids(row['Test Cases'])) check(classOf.has(id), `${where}: unknown test case ${id}`);
  if (row.Status === 'COVERED') check(ids(row['Test Cases']).some(isValid), `${where}: COVERED without a VALID test case`);
  else {
    const closing = ids(row['Gap Closed By']);
    check(closing.length > 0, `${where}: nothing in "Gap Closed By"`);
    for (const id of closing) check(isGapClosed(id), `${where}: unknown ${id} in "Gap Closed By"`);
  }
  for (const id of ids(row['Requirement ID'])) {
    check(requirementIds.has(id), `${where}: unknown requirement ${id}`);
    scenarioRequirements.add(id);
    if (row.Status !== 'COVERED') openScenarios.set(id, [...(openScenarios.get(id) ?? []), row['Scenario ID']]);
  }
}
const closedBy = new Set(scenarios.flatMap((row) => ids(row['Gap Closed By'])));
for (const id of addedIds) check(closedBy.has(id), `${FILES[7]}: ${id} closes no scenario`);

for (const row of matrix) {
  const id = row['BRD Requirement ID'];
  const where = `${FILES[2]}: ${id}`;
  check(requirementIds.has(id), `${where} is not in ${FILES[0]}`);
  oneOf(row.Coverage, applicable.has(id) ? ['FULL', 'PARTIAL', 'NONE'] : ['N/A'], where);
  for (const testCase of ids(row['Existing Test Cases'])) check(classOf.has(testCase), `${where}: unknown test case ${testCase}`);
  if (applicable.has(id)) check(scenarioRequirements.has(id), `${where} has no scenario in ${FILES[7]}`);
  if (row.Coverage === 'FULL') {
    check(ids(row['Existing Test Cases']).some(isValid), `${where} is FULL without a VALID test case`);
    check(!openScenarios.has(id), `${where} is FULL but has open scenarios ${openScenarios.get(id)?.join(', ')}`);
  }
}

const originOf = (id) => (addedIds.has(id) ? 'NEW' : correctedIds.has(id) ? 'CORRECTED' : 'EXISTING');
const unclear = new Set([...added, ...corrected].filter((details) => details.unclear).map(({ id }) => id));
for (const id of new Set([...reviewIds, ...addedIds])) check(readinessIds.has(id), `${FILES[6]}: ${id} is missing`);
for (const row of readiness) {
  const id = row['Test Case ID'];
  const where = `${FILES[6]}: ${id}`;
  check(reviewIds.has(id) || addedIds.has(id), `${where} is unknown`);
  oneOf(row.Origin, [originOf(id)], where);
  oneOf(row.Readiness, READINESS, where);
  if (row.Readiness !== 'READY') check(row.Reason && row.Reason !== '-', `${where} has no reason`);
  if (unclear.has(id)) oneOf(row.Readiness, ['BLOCKED'], `${where} needs clarification`);
}

const percent = (part, total) => (total ? `${((100 * part) / total).toFixed(1)}% (${part}/${total})` : 'not applicable');
const countBy = (list, column, value) => list.filter((row) => row[column] === value).length;
const coverage = (value) => countBy(matrix, 'Coverage', value);
const metrics = [
  '| Metric | Value |',
  '|---|---|',
  `| Total BRD requirements | ${requirementIds.size} |`,
  `| Applicable requirements | ${applicable.size} |`,
  `| Total API endpoints | ${endpoints.length} |`,
  `| Total existing test cases | ${reviewIds.size} |`,
  ...CLASSES.map((name) => `| Existing test cases: ${name} | ${countBy(reviews, 'Classification', name)} |`),
  `| Requirements fully covered | ${coverage('FULL')} |`,
  `| Requirements partially covered | ${coverage('PARTIAL')} |`,
  `| Requirements not covered | ${coverage('NONE')} |`,
  `| Missing API scenarios | ${countBy(scenarios, 'Status', 'MISSING')} |`,
  `| Partially covered API scenarios | ${countBy(scenarios, 'Status', 'PARTIAL')} |`,
  `| New test cases | ${addedIds.size} |`,
  ...READINESS.map((name) => `| Automation: ${name} | ${countBy(readiness, 'Readiness', name)} |`),
  `| Requirement coverage | ${percent(coverage('FULL'), applicable.size)} |`,
  ...DIMENSIONS.map((name) => {
    const inDimension = scenarios.filter((row) => row.Dimension === name);
    return `| Scenario coverage: ${name} | ${percent(countBy(inDimension, 'Status', 'COVERED'), inDimension.length)} |`;
  }),
].join('\n');

console.log(metrics);
check(text[7].includes(metrics), `${FILES[7]}: does not contain the metrics block above, unchanged`);
if (errors.length > 0) {
  console.error(`\n${errors.length} error(s):\n${errors.map((error) => `- ${error}`).join('\n')}`);
  process.exit(1);
}
console.log('\nOK');
