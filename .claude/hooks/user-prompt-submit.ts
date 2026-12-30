// UserPromptSubmit: recognizes API testing tasks and reminds Claude of the standards for them.
import { context, runHook } from './utils/hook-input';
import { readEvents, record } from './utils/logging';
import { findDocuments } from './utils/project-context';
import { redact } from './utils/security-checks';

const TESTS = String.raw`(tests?|specs?|test[- ]?cases?|scenarios?|suites?)`;
const INTENTS: { name: string; pattern: RegExp; hint?: string }[] = [
  { name: 'BRD-based test cases', pattern: /\b(brd|srs|requirements?|user stor(y|ies)|acceptance criteria)\b/i, hint: 'Cite a requirement ID for every case. Where the documents are silent, ask a question instead of assuming.' },
  { name: 'generation', pattern: new RegExp(`\\b(write|generate|create|add|implement|automate|design|cover)\\b.{0,60}\\b${TESTS}\\b`, 'i'), hint: 'Extend the existing clients, factories and fixtures first. Continue the ID sequence of the spec.' },
  { name: 'execution', pattern: new RegExp(`\\b(run|execute|re-?run|launch)\\b.{0,40}\\b${TESTS}\\b`, 'i'), hint: 'Use `bun run test [file] [--grep ID]`, never `bun test`. Report the counts that Playwright printed.' },
  { name: 'regression', pattern: /\bregression\b/i, hint: 'Tag with @regression, and critical paths also with @smoke.' },
  { name: 'negative', pattern: /\bnegative\b|\binvalid (input|data|payload|token|request)|\berror (handling|responses?)\b/i, hint: 'Check errors with expectError(response, status). The API checks 401, 403, 404, 400, then 409.' },
  { name: 'edge cases', pattern: /\bedge[- ]cases?\b|\bboundar(y|ies)\b/i, hint: 'Test the exact limit and one step on each side of it.' },
  { name: 'security', pattern: /\b(security|owasp|injection|bola|bfla|idor|penetration)\b/i, hint: 'Stay on the target in .env, never production. Back each finding with its request and response, secrets masked.' },
  { name: 'authentication and authorization', pattern: /\b(auth|authenticat\w+|authoriz\w+|permissions?|roles?|login|tokens?|40[13])\b/i, hint: 'Expected statuses per role live in src/data/permissions.ts.' },
  { name: 'performance', pattern: /\b(performance|load|stress|latency|throughput|response times?)\b/i, hint: 'The fake API says nothing about real performance. Agree on the target and the limits first.' },
  { name: 'integration', pattern: /\b(integration|end-to-end|workflows?|contracts?)\b/i },
  { name: 'debugging', pattern: /\b(debug|fix|fail(s|ed|ing|ures?)?|flaky|broken|investigate)\b/i, hint: 'Find the cause before changing an expectation. The `api-calls` attachment of a failed test shows each call.' },
  { name: 'reporting', pattern: /\b(reports?|results|summary|evidence)\b/i, hint: 'Report only results of a real run, with failed and skipped tests by ID.' },
  { name: 'coverage', pattern: /\bcoverage\b|\b(gaps?|untested|missing (tests?|scenarios?))\b/i, hint: 'Give each percentage with its fraction and the list behind it.' },
];
const API = /\b(apis?|endpoints?|rest|https?|openapi|swagger|postman|status codes?|apirequestcontext|playwright)\b|\b(GET|POST|PUT|PATCH|DELETE)\s+\/?\w|\b(AUTH|CRUD|PERM|VAL)-\d+|\.spec\.ts\b|src\/clients/i;
const TEST_WORD = new RegExp(`\\b${TESTS}\\b|\\btesting\\b`, 'i');

/** The task areas of a prompt. Empty when it is not about API tests. */
export function detectIntents(prompt: string) {
  const found = INTENTS.filter(({ pattern }) => pattern.test(prompt));
  // In this project "run the smoke tests" is about the API, even without that word.
  const direct = TEST_WORD.test(prompt) && found.some(({ name }) => ['generation', 'execution', 'coverage', 'BRD-based test cases'].includes(name));
  return direct || (API.test(prompt) && (TEST_WORD.test(prompt) || found.some(({ name }) => ['debugging', 'security', 'performance', 'coverage', 'negative', 'edge cases'].includes(name)))) ? found : [];
}

const STANDARDS = `- TypeScript only, with Playwright's APIRequestContext behind the clients in src/clients/ (they return the raw response and never assert).
- AAA: arrange, act, assert, separated by blank lines. No duplicated code: reuse fixtures, factories and schemas.
- Each test is independent: it creates its own data with createUser() or buildUser(), and the fixture cleans up.
- Assert the status explicitly, then the body with a strict schema. After a change, read the data back.
- Configuration and credentials come only from .env through src/config/env.ts.
- Trace each test case to a requirement and to the API specification.`;

if (import.meta.main) {
  await runHook('UserPromptSubmit', (input, root) => {
    const prompt = input.prompt ?? '';
    const intents = detectIntents(prompt);
    const events = readEvents(root, input.session_id);
    record(root, input.session_id, { type: 'prompt', api: intents.length > 0, text: redact(prompt).replace(/\s+/g, ' ').slice(0, 400) });
    if (intents.length === 0) return { status: 'unrelated' };

    // The full list once per context. SessionStart brings it back after compaction.
    const lastStart = events.findLastIndex((event) => event.type === 'start');
    const isFirst = !events.slice(lastStart + 1).some((event) => event.type === 'prompt' && event.api);
    const lines = [`API testing task (${intents.map(({ name }) => name).join(', ')}).`];
    if (isFirst) lines.push(STANDARDS);
    else lines.push('The API testing standards given earlier still apply.');
    lines.push(...intents.flatMap(({ hint }) => (hint ? [`- ${hint}`] : [])));
    if (intents.some(({ name }) => name.startsWith('BRD')) && findDocuments(root).length === 0) {
      lines.push('- No BRD or API specification was found in the project. Ask the user for it unless the prompt contains it.');
    }
    return { output: context('UserPromptSubmit', lines.join('\n')), status: 'api-task', detail: { intents: intents.map(({ name }) => name) } };
  });
}
