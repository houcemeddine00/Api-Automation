import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Target = 'local' | 'non-production' | 'production' | 'unknown';

const SECRET_VALUES: [name: string, pattern: RegExp][] = [
  ['private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----(?:[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----)?/g],
  ['JWT', /\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/g],
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g],
  ['GitHub token', /\b(?:gh[pousr]_\w{30,}|github_pat_\w{30,})/g],
  ['Slack token', /\bxox[abprs]-[\w-]{10,}/g],
  ['API key', /\b(?:sk-[\w-]{20,}|[sr]k_live_\w{16,}|AIza[\w-]{35})/g],
  ['credentials in a URL', /(?<=\b[a-z][a-z\d+.-]*:\/\/)[^\s/:@'"$]+:[^\s/@'"$]+(?=@)/gi],
];

const SECRET_WORD = '(?:pass(?:word|wd|phrase)|secret|token|api[_-]?key|private[_-]?key|credentials?)';
/** Matches names such as ADMIN_PASSWORD, apiKey or GITHUB_TOKEN. */
export const SECRET_NAME = new RegExp(`${SECRET_WORD}|\\bauthorization\\b`, 'i');

/** Values that tests use on purpose, to be rejected by the API or by the fake API only. */
const FAKE_VALUE =
  /invalid|wrong|fake|dummy|test|example|sample|placeholder|change|expired|missing|unknown|local|mock|short|weak|redacted|x{4,}|<|\*{3}|^\d+$/i;

export function redact(value: string): string {
  let result = value;
  for (const [, pattern] of SECRET_VALUES) result = result.replace(pattern, '***');
  return result
    .replace(/\b((?:proxy-)?authorization["']?\s*[:=]\s*["']?)(?:(?:bearer|basic|token)\s+)?[^\s"',}]+/gi, '$1***')
    .replace(/\b(bearer\s+)[\w.~+/=-]{8,}/gi, '$1***')
    .replace(new RegExp(`(\\w*${SECRET_WORD}\\w*["']?\\s*[:=]\\s*)("[^"]*"|'[^']*'|[^\\s"',;}]+)`, 'gi'), '$1***');
}

/** Real-looking secrets in any text, such as a JWT or a private key. Returns their kinds, never their values. */
export function findSecrets(content: string): string[] {
  return SECRET_VALUES.filter(([, pattern]) => content.search(pattern) >= 0).map(([name]) => name);
}

/** Literals assigned to a password, token or key. Lines only, never values. */
export function findCredentialLiterals(content: string): number[] {
  const assignment = new RegExp(`\\w*${SECRET_WORD}["']?\\s*[:=]\\s*(["'\`])([^"'\`\\n]{8,})\\1`, 'gi');
  const bearer = /(["'`])(?:bearer|basic)\s+([\w.~+/=-]{8,})\1/gi;
  return [assignment, bearer].flatMap((pattern) =>
    [...content.matchAll(pattern)]
      .filter(([, , value = '']) => !FAKE_VALUE.test(value) && !value.includes('${'))
      .map((match) => content.slice(0, match.index).split('\n').length),
  );
}

/** `.env`, `.env.local`, `.env.production`, but not `.env.example`. */
export function isEnvFile(path: string): boolean {
  const name = path.replaceAll('\\', '/').split('/').pop() ?? '';
  return /^\.env(\..+)?$/i.test(name) && !/\.(example|sample|template|dist)$/i.test(name);
}

const PRODUCTION = /^(prod|production|prd|live)\d*$/i;
const NON_PRODUCTION = /^(dev|develop|development|test|testing|qa|uat|sit|stg|stage|staging|sandbox|preview|mock|demo|int|preprod|nonprod)\d*$/i;

/** True for a word such as `prod` in `db-prod.acme.com`, but not in `pre-prod` or `product`. */
export function mentionsProduction(value: string): boolean {
  return value
    .replace(/(pre|non)[-_]?prod(uction)?/gi, '')
    .split(/[^a-z\d]+/i)
    .some((word) => PRODUCTION.test(word));
}

const list = (name: string) => (process.env[name] ?? '').toLowerCase().split(',').map((host) => host.trim()).filter(Boolean);

/** Classifies by host name and by first path segment, such as AWS stages (`/prod`). */
export function classifyUrl(url: string): Target {
  let parsed: URL;
  try {
    parsed = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(url) ? url : `http://${url}`);
  } catch {
    return 'unknown';
  }
  const host = parsed.hostname.toLowerCase();
  if (/^(localhost|127(\.\d+){3}|0\.0\.0\.0|\[::1\]|host\.docker\.internal)$|\.localhost$/.test(host)) return 'local';
  if (list('HOOKS_PRODUCTION_HOSTS').includes(host)) return 'production';
  if (list('HOOKS_SAFE_HOSTS').includes(host)) return 'non-production';
  const place = `${host}/${parsed.pathname.split('/')[1] ?? ''}`;
  if (mentionsProduction(place)) return 'production';
  if (/(^|\.)example\.(com|org|net)$|\.(test|example|invalid)$/.test(host)) return 'non-production';
  if (/(pre|non)[-_]?prod/.test(host) || host.split(/[.\-_]/).some((word) => NON_PRODUCTION.test(word))) return 'non-production';
  return 'unknown';
}

/** Reads variable names from an env file. Values are dropped here, except the two that hold no secret. */
export function readEnvFile(root: string, file = '.env') {
  const path = join(root, file);
  const names: string[] = [];
  const empty: string[] = [];
  const settings: Record<string, string> = {};
  if (!existsSync(path)) return { exists: false, names, empty, settings };
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;
    const [, name = '', value = ''] = match;
    names.push(name);
    if (value.trim() === '') empty.push(name);
    if (name === 'API_BASE_URL' || name === 'USE_MOCK_API') settings[name] = value.trim().replace(/^(["'])(.*)\1$/, '$2');
  }
  return { exists: true, names, empty, settings };
}

/** The API that the tests would call. Like dotenv, shell variables win over the file. */
export function apiTarget(root: string, overrides: Record<string, string> = {}): Target {
  const url = overrides.API_BASE_URL ?? process.env.API_BASE_URL ?? readEnvFile(root).settings.API_BASE_URL;
  // Without a URL, env.ts stops the tests before any request.
  return url ? classifyUrl(url) : 'local';
}
