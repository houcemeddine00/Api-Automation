import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { relative, resolve } from 'node:path';
import { protectedReason } from './file-validator';
import { apiTarget, classifyUrl, findSecrets, isEnvFile, mentionsProduction, SECRET_NAME, type Target } from './security-checks';
import { type Command, parseShell, type Shell, type Word } from './shell-parser';

export interface Verdict {
  /** `deny` stops the call. `ask` shows the permission prompt, which is the user's explicit authorization. */
  decision: 'deny' | 'ask';
  rule: string;
  reason: string;
}

export interface Options {
  shell: Shell;
  root: string;
  cwd: string;
}

/** A command after wrappers, package scripts, `bash -c` and variable assignments are resolved. */
interface Resolved {
  name: string;
  args: string[];
  words: Word[];
  command: Command;
  previous?: Command;
  env: Record<string, string>;
  /** Undefined after a `cd` to a folder that only the shell knows. */
  cwd: string | undefined;
}

const deny = (rule: string, reason: string): Verdict => ({ decision: 'deny', rule, reason });
const ask = (rule: string, reason: string): Verdict => ({ decision: 'ask', rule, reason });

const WRAPPERS = new Set(['rtk', 'bypass', 'sudo', 'command', 'nohup', 'time', 'exec', 'builtin', 'winpty', 'env', 'nice', 'timeout', 'xargs', 'npx', 'bunx', 'then', 'do', 'else', 'if', 'elif', 'while', 'until', '!']);
const ASSIGNMENT = /^([A-Za-z_]\w*)=([\s\S]*)$/;
const PACKAGE_MANAGERS = new Set(['bun', 'npm', 'pnpm', 'yarn']);

const baseName = (path: string) => (path.replaceAll('\\', '/').split('/').pop() ?? '').toLowerCase().replace(/\.(exe|cmd|bat)$/, '');

function packageScript(root: string, name: string): string | undefined {
  try {
    const { scripts } = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
    return scripts?.[name];
  } catch {
    return undefined;
  }
}

function resolveCommands(script: string, options: Options, env: Record<string, string> = {}, depth = 0): Resolved[] {
  const result: Resolved[] = [];
  let cwd: string | undefined = options.cwd;
  let previous: Command | undefined;
  const shellEnv = { ...env };

  for (const command of parseShell(script, options.shell)) {
    const before = previous?.next === command ? previous : undefined;
    previous = command;
    let words = command.words;
    const local = { ...shellEnv };

    // PowerShell: $env:NAME = 'value'
    const assigned = /^\$env:(\w+)(?:=([\s\S]*))?$/i.exec(words[0]?.text ?? '');
    if (assigned?.[1] && (assigned[2] !== undefined || words[1]?.text.startsWith('='))) {
      shellEnv[assigned[1]] = assigned[2] || (words[1]?.text.slice(1) ?? '') || (words[2]?.text ?? '');
      continue;
    }

    for (let first = words[0]; first; first = words[0]) {
      const assignment = ASSIGNMENT.exec(first.text);
      const wrapper = baseName(first.text);
      if (assignment?.[1]) local[assignment[1]] = assignment[2] ?? '';
      else if (!WRAPPERS.has(wrapper) || (wrapper === 'env' && words.length === 1)) break;
      words = words.slice(1);
      if (wrapper === 'xargs' || wrapper === 'npx' || wrapper === 'bunx' || wrapper === 'sudo' || wrapper === 'env' || wrapper === 'nice' || wrapper === 'timeout') {
        while (words[0] && /^(-|\d+[smhd]?$)/.test(words[0].text)) words = words.slice(1);
      }
    }
    if (!words[0]) {
      // `NAME=value` alone changes the shell for the commands after it.
      if (command.words.length > 0) Object.assign(shellEnv, local);
      if (command.redirects.length === 0) continue;
    }

    const name = baseName(words[0]?.text ?? '');
    const args = words.slice(1).map((word) => word.text);
    const inner = (text: string, extra: Partial<Options> = {}) => {
      if (depth < 4) {
        const found = resolveCommands(text, { ...options, cwd: cwd ?? options.cwd, ...extra }, local, depth + 1);
        // The result of a nested command is only known when its own line is.
        result.push(...found.map((item) => (command.masked ? { ...item, command: { ...item.command, masked: true } } : item)));
      }
    };

    if (name === 'export' || name === 'set' || name === 'declare') {
      for (const arg of args) {
        const match = ASSIGNMENT.exec(arg);
        if (match?.[1]) shellEnv[match[1]] = match[2] ?? '';
      }
    }
    if (name === 'cd' || name === 'pushd' || name === 'set-location' || name === 'sl') {
      const target = args.find((arg) => !arg.startsWith('-'));
      const path = target === undefined ? homedir() : expandPath(target, local);
      cwd = path === undefined || cwd === undefined ? undefined : resolve(cwd, path);
      continue;
    }
    if (/^(bash|sh|zsh|dash|powershell|pwsh)$/.test(name)) {
      const flag = args.findIndex((arg) => /^-(\w*c|command)$/i.test(arg));
      if (flag >= 0) {
        const powershell = name === 'powershell' || name === 'pwsh';
        inner(powershell ? args.slice(flag + 1).join(' ') : (args[flag + 1] ?? ''), { shell: powershell ? 'powershell' : 'bash' });
        continue;
      }
    }
    if (name === 'eval' || name === 'iex' || name === 'invoke-expression') {
      inner(args.join(' '));
      continue;
    }
    if (name === 'cmd') {
      inner(args.filter((arg) => !/^\/{1,2}[a-z]$/i.test(arg)).join(' '), { shell: 'powershell' });
      continue;
    }
    if (PACKAGE_MANAGERS.has(name)) {
      const position = args.findIndex((arg) => !arg.startsWith('-'));
      const verb = args[position];
      if (verb === 'x' || verb === 'dlx') {
        inner(args.slice(position + 1).map(quote).join(' '), { shell: 'bash' });
        continue;
      }
      const scriptName = verb === 'run' ? args[position + 1] : verb;
      const isScript = scriptName !== undefined && (verb === 'run' || (name !== 'bun' && !['install', 'publish', 'exec', 'add', 'ci'].includes(scriptName)));
      const body = isScript ? packageScript(options.root, scriptName) : undefined;
      if (body) {
        const extra = args.slice(position + (verb === 'run' ? 2 : 1)).filter((arg) => arg !== '--');
        inner([body, ...extra.map(quote)].join(' '), { shell: 'bash' });
        continue;
      }
    }
    result.push({ name, args, words: words.slice(1), command, previous: before, env: { ...process.env, ...local } as Record<string, string>, cwd });
  }
  return result;
}

const quote = (arg: string) => `'${arg.replaceAll("'", `'\\''`)}'`;

/** Replaces the home and temp folders and the known variables. Undefined when only the shell knows the value. */
function expandPath(path: string, env: Record<string, string> = {}): string | undefined {
  const expanded = path
    .replace(/\$\{?(?:env:)?(\w+)\}?/gi, (all, name: string) => env[name] ?? all)
    .replace(/^~(?=$|[\\/])/, homedir())
    .replace(/\$\{?(HOME|env:USERPROFILE|env:HOME)\}?(?=$|[\\/])/i, homedir())
    .replace(/(\$\{?(TMPDIR|TEMP|TMP|env:TEMP|env:TMP)\}?|^\/tmp)(?=$|[\\/])/i, tmpdir())
    .replace(/^\/([a-z])(?=\/|$)/i, '$1:/');
  return /[$`]|%\w+%/.test(expanded) ? undefined : expanded;
}

const normal = (path: string) => {
  const slashes = path.replaceAll('\\', '/').replace(/(?<=.)\/+$/, '');
  return process.platform === 'win32' ? slashes.toLowerCase() : slashes;
};
const isInside = (path: string, folder: string) => normal(path) === normal(folder) || `${normal(path)}/`.startsWith(`${normal(folder)}/`);

const TEMP_DIRS = [tmpdir(), '/tmp'];
try {
  // On Windows, TEMP can hold a short name such as MOSBAH~1.
  TEMP_DIRS.push(realpathSync.native(tmpdir()));
} catch {
  // Without a temp folder, only the names above count.
}

function checkDelete(targets: string[], recursive: boolean, { cwd, env }: Resolved, root: string): Verdict | undefined {
  let verdict: Verdict | undefined;
  for (const target of targets) {
    const glob = /[*?[]/.exec(target);
    const isGlob = glob !== null && !/[$`]/.test(target);
    const folder = isGlob ? target.slice(0, glob.index).replace(/[^\\/]*$/, '') || '.' : target;
    const path = expandPath(folder, env);
    if (path === undefined || cwd === undefined) {
      if (recursive) verdict ??= ask('recursive-delete', `The path "${target}" of this recursive deletion is only known to the shell.`);
      continue;
    }
    const full = resolve(cwd, path);
    const wide = recursive || isGlob;
    if (wide && (isInside(root, full) || isInside(homedir(), full))) {
      // `rm *.log` in the root matches only some files, so it does not wipe the folder.
      if (recursive && (!isGlob || /[\\/]?\*$/.test(target.slice(glob.index - 1)) || target === '*')) {
        return deny('recursive-delete', `This would delete "${target}", which contains the whole project, your home folder or a drive.`);
      }
      verdict ??= ask('delete', `"${target}" matches files in the root of the project or home folder.`);
      continue;
    }
    if (!isInside(full, root)) {
      if (recursive && !TEMP_DIRS.some((temp) => isInside(full, temp))) {
        verdict ??= ask('recursive-delete', `"${target}" is a recursive deletion outside the project.`);
      }
      continue;
    }
    const rel = relative(root, full).replaceAll('\\', '/');
    if (/^\.git(\/|$)/.test(rel)) return deny('recursive-delete', 'Deleting .git destroys the project history.');
    if (/^(node_modules|dist|build|coverage|\.claude\/hooks\/logs)(\/|$)|\.tsbuildinfo$/.test(rel)) continue;
    const reason = protectedReason(rel);
    if (reason) verdict ??= ask('protected-delete', `"${rel}" is protected (${reason}).`);
    else if (recursive) verdict ??= ask('recursive-delete', `"${rel}" would be deleted with all its content.`);
  }
  return verdict;
}

function deletion(command: Resolved, root: string): Verdict | undefined {
  const { name, args } = command;
  const plain = args.filter((arg) => !arg.startsWith('-'));
  if (name === 'rm' || name === 'unlink' || name === 'rimraf' || name === 'shred') {
    return checkDelete(plain, name === 'rimraf' || args.some((arg) => /^-[a-z]*r|^--recursive$/i.test(arg)), command, root);
  }
  if (/^(remove-item|ri|del|erase|rd|rmdir)$/.test(name)) {
    const targets = plain.filter((arg) => !/^\/{1,2}[a-z]$/i.test(arg)).flatMap((arg) => arg.split(','));
    return checkDelete(targets.filter(Boolean), args.some((arg) => /^(-r(ecurse)?|\/{1,2}s|-rf)$/i.test(arg)), command, root);
  }
  if (name === 'find' && (args.includes('-delete') || /-exec(dir)?\s+(rm|unlink)\b/.test(args.join(' ')))) {
    const start = args.findIndex((arg) => /^[-(!]/.test(arg));
    const targets = args.slice(0, start < 0 ? 1 : start);
    const hasFilter = args.some((arg) => /^-i?(name|path|regex)$/.test(arg));
    if (!hasFilter) return checkDelete(targets.length ? targets : ['.'], true, command, root);
    return ask('recursive-delete', 'find deletes every match in all subfolders.');
  }
  if (/^(mkfs(\..+)?|format|diskpart)$/.test(name)) return deny('disk', `${name} erases a disk.`);
  if (name === 'dd' && args.some((arg) => arg.startsWith('of=/dev/'))) return deny('disk', 'dd would write directly to a device.');
  return undefined;
}

function git({ args, cwd }: Resolved, root: string): Verdict | undefined {
  let position = 0;
  while (args[position]?.startsWith('-')) position += /^(-C|-c|--git-dir|--work-tree)$/.test(args[position] ?? '') ? 2 : 1;
  const verb = args[position];
  const rest = args.slice(position + 1);
  const has = (pattern: RegExp) => rest.some((arg) => pattern.test(arg));
  const lost = 'and cannot be undone';

  if (verb === 'reset' && has(/^--(hard|merge)$/)) return ask('git-reset', `git reset --hard discards uncommitted changes ${lost}.`);
  if (verb === 'clean' && has(/^(-[a-z]*f[a-z]*|--force)$/) && !has(/^(-[a-z]*n[a-z]*|--dry-run)$/)) return ask('git-clean', `git clean deletes untracked files ${lost}.`);
  if (verb === 'push' && (has(/^(-[a-z]*f|--force.*|--mirror|--delete|-d)$/) || has(/^[+:]./))) return ask('git-force-push', 'This push rewrites or deletes history on the remote.');
  if (verb === 'branch' && (has(/^-D$/) || (has(/^(-d|--delete)$/) && has(/^(-f|--force)$/)))) return ask('git-branch-delete', 'This deletes a branch even when it is not merged.');
  if (verb === 'stash' && has(/^(drop|clear)$/)) return ask('git-stash', `This deletes stashed work ${lost}.`);
  if ((verb === 'checkout' && (rest.includes('--') || rest.includes('.') || has(/^(-f|--force)$/))) || (verb === 'restore' && !has(/^(--staged|-S)$/))) {
    return ask('git-discard', `This discards uncommitted changes ${lost}.`);
  }
  if (verb === 'filter-branch' || verb === 'filter-repo' || (verb === 'reflog' && has(/^expire$/))) return ask('git-history', 'This rewrites the project history.');
  if (verb === 'rm' && !rest.includes('--cached')) {
    const file = rest.find((arg) => !arg.startsWith('-') && protectedReason(arg));
    if (file) return ask('protected-delete', `"${file}" is protected (${protectedReason(file)}).`);
  }

  if (verb === 'add' || verb === 'stage' || verb === 'commit') {
    const secret = 'Env files hold credentials and must stay out of git. Keep .env in .gitignore.';
    if (verb !== 'commit' && has(/./) && rest.some(isEnvFile)) return deny('commit-env', secret);
    const run = (...command: string[]) => spawnSync('git', command, { cwd: cwd ?? root, encoding: 'utf8', timeout: 3000 });
    const broad = verb === 'commit' ? has(/^(-[a-z]*a[a-z]*|--all)$/) : has(/^(-A|--all|-u|\.|\*|:\/)$/);
    if (broad && existsSync(resolve(root, '.env'))) {
      // Exit code 1 means "not ignored". 128 means "not a repository".
      if (verb !== 'commit' && run('check-ignore', '-q', resolve(root, '.env')).status === 1) return deny('commit-env', secret);
    }
    if (verb === 'commit') {
      const staged = run('diff', '--cached', '--name-only', '--diff-filter=d').stdout ?? '';
      if (staged.split('\n').some((file) => isEnvFile(file.trim()))) return deny('commit-env', `${secret} Unstage it with "git restore --staged".`);
    }
  }
  return undefined;
}

const CURL_VALUE_FLAGS = /^(-[HAbceEKmortuUwxyYzC]|--(header|user-agent|cookie|cookie-jar|output|user|proxy|max-time|connect-timeout|retry|retry-delay|write-out|cacert|cert|key|referer|resolve|config))$/;

/** Method and URLs of a request made with a command-line client. */
function httpRequest({ name, args }: Resolved): { method: string; urls: string[] } | undefined {
  let method: string | undefined;
  let body = false;
  const urls: string[] = [];
  if (name === 'curl') {
    let get = false;
    for (let i = 0; i < args.length; i++) {
      const arg = args[i] ?? '';
      const short = /^-[a-zA-Z]*X(.*)$/.exec(arg);
      if (arg === '--request') method = args[++i];
      else if (arg.startsWith('--request=')) method = arg.slice(10);
      else if (short) method = short[1] || args[++i];
      else if (arg === '-G' || arg === '--get') get = true;
      else if (arg === '-I' || arg === '--head') method ??= 'HEAD';
      else if (arg === '-T' || arg === '--upload-file') {
        method ??= 'PUT';
        i++;
      } else if (/^(-[a-zA-Z]*[dF]|--(data|json|form)[\w-]*)$/.test(arg)) {
        body = true;
        i++;
      } else if (/^(-[dF].|--(data|json|form)[\w-]*=)/.test(arg)) body = true;
      else if (arg === '--url') urls.push(args[++i] ?? '');
      else if (CURL_VALUE_FLAGS.test(arg) || /^-[a-zA-Z]*[Hou]$/.test(arg)) i++;
      else if (!arg.startsWith('-')) urls.push(arg);
    }
    if (get) method ??= 'GET';
  } else if (name === 'wget') {
    for (const [i, arg] of args.entries()) {
      if (/^--(post|body)-(data|file)/.test(arg)) body = true;
      if (arg.startsWith('--method')) method = arg.split('=')[1] ?? args[i + 1];
      if (/^https?:|\$/.test(arg)) urls.push(arg);
    }
  } else if (/^(invoke-restmethod|irm|invoke-webrequest|iwr)$/.test(name)) {
    for (const [i, arg] of args.entries()) {
      if (/^-(custom)?m(ethod)?$/i.test(arg)) method = args[i + 1];
      if (/^-uri$/i.test(arg)) urls.push(args[i + 1] ?? '');
      else if (/^https?:/.test(arg) && !/^-/.test(args[i - 1] ?? '')) urls.push(arg);
    }
  } else if (/^(http|https|xh|xhs)$/.test(name)) {
    const plain = args.filter((arg) => !arg.startsWith('-'));
    if (/^[A-Z]+$/.test(plain[0] ?? '')) method = plain.shift();
    urls.push(plain.shift() ?? '');
    body = plain.some((arg) => /=/.test(arg) && !/==/.test(arg));
  } else return undefined;
  return { method: (method ?? (body ? 'POST' : 'GET')).toUpperCase(), urls: urls.filter(Boolean) };
}

function urlTarget(url: string, env: Record<string, string>, root: string): Target {
  let whole = url;
  for (let pass = 0; pass < 3; pass++) {
    whole = whole.replace(/\$\{?(?:env:)?(\w+)\}?/gi, (all, name: string) => env[name] ?? all);
  }
  if (/^["']?\$\{?(?:env:)?API_BASE_URL\b/i.test(whole)) return apiTarget(root, env);
  // The host decides. A variable in the path does not matter.
  const host = /^(?:[a-z]+:\/\/)?[^/]*/i.exec(whole)?.[0] ?? '';
  return host.includes('$') ? 'unknown' : classifyUrl(whole.replace(/\$.*$/, ''));
}

const MUTATING = (method: string) => !['GET', 'HEAD', 'OPTIONS'].includes(method);

function http(command: Resolved, root: string): Verdict | undefined {
  const request = httpRequest(command);
  if (!request) return undefined;
  const { method, urls } = request;
  const { args } = command;
  const verbose = args.some((arg) => /^(-[a-zA-Z]*v[a-zA-Z]*|--verbose|--trace(-ascii)?|--debug)$/.test(arg)) && command.name === 'curl';
  if (verbose && args.some((arg) => /^(proxy-)?authorization\s*:/i.test(arg) || /^(-u|--user|--oauth2-bearer)/.test(arg))) {
    return deny('credential-output', 'curl -v prints the Authorization header. Remove -v, or use -i to see only the response headers.');
  }
  if (args.some((arg) => /(^|=)@/.test(arg) && isEnvFile(arg.replace(/^.*@/, '')))) return deny('credential-output', 'This sends the content of an env file.');
  if (!MUTATING(method)) return undefined;
  let verdict: Verdict | undefined;
  for (const url of urls) {
    const target = urlTarget(url, command.env, root);
    if (target === 'production') return deny('production-request', `${method} would change data in production. Only GET, HEAD and OPTIONS are allowed there.`);
    if (target === 'unknown') verdict ??= ask('unknown-request', `${method} changes data on a host that is not known to be a test environment. Add it to HOOKS_SAFE_HOSTS or HOOKS_PRODUCTION_HOSTS to settle this.`);
    if (target === 'non-production' && method === 'DELETE') verdict ??= ask('shared-data', 'DELETE removes data from a shared environment.');
  }
  return verdict;
}

const isPlaywrightRun = ({ name, args }: Resolved) =>
  name === 'playwright' && args[0] === 'test' && !args.some((arg) => /^--(list|help|ui)$/.test(arg));

/** The suite creates and deletes users, so where it points matters as much as a DELETE. */
function loadOrSuite(command: Resolved, root: string): Verdict | undefined {
  const suite = isPlaywrightRun(command);
  if (!suite && !/^(k6|artillery|autocannon|wrk|ab|hey|vegeta|sqlmap|ffuf|nuclei)$/.test(command.name)) return undefined;
  const urls = command.args.filter((arg) => /^https?:/.test(arg));
  const targets = suite || urls.length === 0 ? [apiTarget(root, command.env)] : urls.map((url) => urlTarget(url, command.env, root));
  const what = suite ? 'The tests create and delete users' : `${command.name} puts load on the API or attacks it`;
  if (targets.includes('production')) return deny('production-tests', `${what}, and the target is production. Set API_BASE_URL to a test environment.`);
  if (targets.includes('unknown')) return ask('unknown-tests', `${what}, and the target is not known to be a test environment. Add its host to HOOKS_SAFE_HOSTS to settle this.`);
  return undefined;
}

const DATABASE_CLIENT = /^(psql|mysql|mariadb|sqlcmd|sqlite3|mongosh?|redis-cli|clickhouse-client)$/;
const DESTRUCTIVE_SQL = /\b(drop\s+(table|database|schema|index|view)|truncate|delete\s+from|alter\s+table|dropDatabase|deleteMany|deleteOne|flushall|flushdb)\b/i;
const WRITING_SQL = /\b(insert\s+into|update\s+\S+\s+set|create\s+(table|database)|replace\s+into|insertMany|insertOne|updateMany|updateOne)\b/i;

function database({ name, args, command, previous }: Resolved): Verdict | undefined {
  const line = [name, ...args].join(' ');
  const production = args.some(mentionsProduction);
  if (DATABASE_CLIENT.test(name)) {
    const sql = [line, command.stdin, ...(previous?.words.map((word) => word.text) ?? [])].join('\n');
    const destructive = DESTRUCTIVE_SQL.test(sql);
    if (production && (destructive || WRITING_SQL.test(sql))) return deny('production-database', 'This changes a production database.');
    if (destructive) return ask('database', 'This deletes or changes database structures or rows.');
    return undefined;
  }
  if (name === 'dropdb') return production ? deny('production-database', 'This drops a production database.') : ask('database', 'This drops a database.');
  if (/^(prisma|knex|sequelize|sequelize-cli|typeorm|drizzle-kit|flyway|liquibase|alembic|supabase|rake|rails|dotnet-ef)$/.test(name) &&
    /\b(migrate|migration:\w+|db:(migrate|reset|drop|seed)\S*|db|push|reset|rollback|drop\S*|clean|update|upgrade|downgrade|undo\S*)\b/i.test(args.join(' ')) &&
    !/\b(status|generate|validate|info|history|current|list|--help)\b/i.test(args.join(' '))) {
    if (production) return deny('production-database', 'This migrates or resets a production database.');
    return ask('database-migration', 'This changes a database schema, and a reset also deletes its data.');
  }
  return undefined;
}

function deployment({ name, args }: Resolved): Verdict | undefined {
  const line = [name, ...args].join(' ');
  if (/^(docker|docker-compose|podman)$/.test(name) && /\bdown\b.*\s(-v|--volumes)\b|\bvolume (rm|prune)\b|\bsystem prune\b/.test(line)) {
    return ask('docker-data', 'This deletes container volumes and the data in them.');
  }
  const removes = /^(kubectl delete|terraform (apply .*-)?destroy|tofu destroy|helm (uninstall|delete)|aws .*\b(delete|terminate|rb)\b|az .*\bdelete\b|gcloud .*\bdelete\b)/.test(line);
  const deploys = /^(vercel\b.*--prod|netlify deploy\b.*--prod|kubectl (apply|rollout|set|patch|scale|replace)|terraform apply|tofu apply|helm (upgrade|install)|(npm|bun|pnpm|yarn) publish|(fly|flyctl|railway|serverless|sls|cdk|eas) (deploy|up|submit)|gh workflow run .*deploy)/.test(line) ||
    (/deploy/i.test(name) && args.some(mentionsProduction));
  if (removes && args.some(mentionsProduction)) return deny('production-infrastructure', 'This deletes production infrastructure.');
  if (removes) return ask('infrastructure', 'This deletes infrastructure.');
  if (deploys && !/--dry-run/.test(line)) return ask('deployment', 'This deploys or publishes. It needs your explicit authorization.');
  return undefined;
}

const READERS = /^(cat|less|more|head|tail|bat|type|gc|get-content|strings|xxd|od|hexdump|base64|nl|tac|sort|uniq|cut|paste|diff|grep|egrep|fgrep|rg|sed|awk|gawk|jq|select-string|sls|findstr|tee|vim|nano|code|scp|rsync)$/;
const PATTERN_FIRST = /^(grep|egrep|fgrep|rg|sed|awk|gawk|jq|findstr)$/;
const PRINTERS = /^(echo|printf|write-output|write-host|write|print)$/;

/** True for commands that show variable names only, such as `cut -d= -f1 .env`. */
function namesOnly(name: string, args: string[]): boolean {
  const line = args.join(' ');
  if (name === 'cut') return /-d\s?=/.test(line) && /-f\s?1(\s|$)/.test(line);
  if (name === 'sed') return /s([/|#])=\.\*(\$)?\1/.test(line) && !line.includes('-i');
  if (/^(grep|egrep|rg)$/.test(name)) return args.some((arg) => /^-[a-z]*[cqlL][a-zA-Z]*$|^--(count|quiet|files-with-matches)$/.test(arg));
  if (name === 'awk') return /-F\s?=/.test(line) && /print \$1\b/.test(line);
  return name === 'wc';
}

const nameOf = (command?: Command) => baseName(command?.words[0]?.text ?? '');
const argsOf = (command?: Command) => command?.words.slice(1).map((word) => word.text) ?? [];

function secrets(resolved: Resolved): Verdict | undefined {
  const { name, args, words, command } = resolved;
  const pipedToNames = command.next !== undefined && namesOnly(nameOf(command.next), argsOf(command.next));
  const names = 'To see the variable names only, run: cut -d= -f1 .env';

  if (READERS.test(name) && !namesOnly(name, args) && !pipedToNames) {
    const plain = args.filter((arg) => !arg.startsWith('-'));
    const files = PATTERN_FIRST.test(name) && !args.some((arg) => /^-[ef]$/.test(arg)) ? plain.slice(1) : plain;
    if (files.some(isEnvFile)) return deny('credential-output', `This prints the values of an env file. ${names}`);
  }
  if (/^(cp|copy|copy-item|mv|move|move-item)$/.test(name) && args.some(isEnvFile)) {
    const files = args.filter((arg) => !arg.startsWith('-'));
    const target = files.at(-1) ?? '';
    if (isEnvFile(target) && !files.slice(0, -1).some(isEnvFile)) {
      return existsSync(resolve(resolved.cwd ?? '.', target)) ? ask('env-overwrite', `This overwrites ${target} and the credentials in it.`) : undefined;
    }
    return ask('env-copy', 'This copies or moves a file with credentials.');
  }

  const dumps =
    (/^(env|printenv)$/.test(name) && args.length === 0) ||
    (name === 'set' && args.length === 0) ||
    (/^(export|declare)$/.test(name) && args.every((arg) => /^-[px]+$/.test(arg))) ||
    (/^(get-childitem|gci|ls|dir)$/.test(name) && args.some((arg) => /^env:[\\/]?\*?$/i.test(arg)));
  if (dumps && !pipedToNames) {
    const filter = command.next;
    const harmlessFilter = filter && /^(grep|egrep|rg|select-string|findstr)$/.test(nameOf(filter)) && argsOf(filter).every((arg) => arg.startsWith('-') || (arg.length > 2 && !SECRET_NAME.test(arg)));
    if (!harmlessFilter) return deny('credential-output', 'This prints every environment variable, including credentials. Name the variable you need, or keep names only with: | cut -d= -f1');
  }
  if (name === 'printenv' && args.some((arg) => SECRET_NAME.test(arg))) return deny('credential-output', 'This prints a credential. Test that it is set without printing it: [ -n "$NAME" ]');

  const variables = (words: Word[]) => words.flatMap((word) => [...word.expandable.matchAll(/\$\{?(?:env:)?([A-Za-z_]\w*)(\S*)/gi)]).filter(([, variable = '', rest = '']) => SECRET_NAME.test(variable) && !/^:?\+/.test(rest));
  const printed = PRINTERS.test(name) ? variables(words) : /^\$env:/i.test(name) && args.length === 0 ? variables([{ text: name, expandable: name }]) : [];
  if (printed.length > 0) {
    const consumer = nameOf(command.next);
    const isConsumed = command.redirects.length > 0 || (consumer !== '' && !/^(cat|tee|head|tail|base64|grep|less|more|out-host|out-string|xxd|rev)$/.test(consumer));
    if (!isConsumed) return deny('credential-output', 'This prints a credential. Test that it is set without printing it: [ -n "$NAME" ]');
  }
  return undefined;
}

/** `node -e`, `bun -e`, `python -c`: the text is code, so only clear cases count. */
function inlineCode({ name, args }: Resolved): Verdict | undefined {
  if (!/^(node|bun|deno|python3?|py|ruby|perl)$/.test(name)) return undefined;
  const flag = args.findIndex((arg) => /^(-e|-c|-p|-pe|--eval|--print|eval)$/.test(arg));
  const code = flag < 0 ? '' : (args[flag + 1] ?? '');
  if (/(log|print|write)\w*\(\s*(JSON\.stringify\()?\s*(process\.env|Bun\.env|os\.environ)\s*[,)]/.test(code)) return deny('credential-output', 'This prints every environment variable, including credentials.');
  const printed = /(?:log|print|write)\w*\([^)]*(?:process\.env|Bun\.env|os\.environ)[.[(]["']?(\w+)/.exec(code);
  if (printed?.[1] && SECRET_NAME.test(printed[1])) return deny('credential-output', 'This prints a credential.');
  const urls = code.match(/https?:\/\/[^\s"'`)]+/g) ?? [];
  if (/\b(DELETE|PUT|PATCH|POST)\b|\.(delete|put|patch|post)\(/.test(code)) {
    if (urls.some((url) => classifyUrl(url) === 'production')) return deny('production-request', 'This code changes data in production.');
    if (urls.some((url) => classifyUrl(url) === 'unknown')) return ask('unknown-request', 'This code changes data on a host that is not known to be a test environment.');
  }
  if (/\b(rmSync|rm|rmdirSync|rmtree)\([^)]*(recursive\s*:\s*true|$)|shutil\.rmtree\(/.test(code)) return ask('recursive-delete', 'This code deletes folders recursively.');
  return undefined;
}

function redirects({ command, cwd, env }: Resolved, root: string): Verdict | undefined {
  for (const { append, target } of command.redirects) {
    const path = expandPath(target, env);
    if (path === undefined || cwd === undefined) continue;
    const full = resolve(cwd, path);
    if (isEnvFile(full)) return ask('env-overwrite', 'This changes a file with credentials.');
    if (append || !isInside(full, root) || !existsSync(full)) continue;
    const reason = protectedReason(relative(root, full));
    if (reason) return ask('protected-overwrite', `This replaces "${target}", which is protected (${reason}).`);
  }
  return undefined;
}

/** Returns the strictest verdict, or undefined when the normal permission rules should decide. */
export function validateCommand(script: string, options: Options): Verdict | undefined {
  const kinds = findSecrets(script);
  if (kinds.length > 0) return deny('credential-literal', `The command contains a ${kinds.join(' and a ')}. Read it from an environment variable.`);
  const verdicts = resolveCommands(script, options).flatMap((command) => [
    deletion(command, options.root),
    command.name === 'git' ? git(command, options.root) : undefined,
    secrets(command),
    http(command, options.root),
    loadOrSuite(command, options.root),
    database(command),
    deployment(command),
    inlineCode(command),
    redirects(command, options.root),
  ]);
  return verdicts.find((verdict) => verdict?.decision === 'deny') ?? verdicts.find((verdict) => verdict);
}

export interface Run {
  kind: 'test' | 'typecheck' | 'lint' | 'hooks-test';
  args: string[];
  /** True when the exit code of the whole line does not show the result of this command. */
  masked: boolean;
}

/** Finds the checks that a command line runs, also through package scripts such as `bun run lint`. */
export function detectRuns(script: string, options: Options): Run[] {
  return resolveCommands(script, options).flatMap((command): Run[] => {
    const { name, args } = command;
    const run = (kind: Run['kind']): Run[] => [{ kind, args, masked: command.command.masked }];
    if (isPlaywrightRun(command)) return run('test');
    if (name === 'bun' && args[0] === 'test' && args.some((arg) => arg.includes('.claude/hooks'))) return run('hooks-test');
    if (args.some((arg) => /^(--version|--help|-v|-h|--init)$/.test(arg))) return [];
    if (name === 'tsc') return run('typecheck');
    if (name === 'eslint') return run('lint');
    return [];
  });
}

