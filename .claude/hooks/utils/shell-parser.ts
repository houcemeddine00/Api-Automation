/** Splits Bash and PowerShell text into commands, so that rules look at what runs and not at quoted text. */

export type Shell = 'bash' | 'powershell';

export interface Word {
  text: string;
  /** The part outside single quotes, where the shell replaces variables. */
  expandable: string;
}

export interface Command {
  words: Word[];
  redirects: { append: boolean; target: string }[];
  /** Here-document body. */
  stdin: string;
  /** The command that receives this one's output through a pipe. */
  next?: Command;
  /** True when another command follows, so the exit code of the whole line says nothing about this one. */
  masked: boolean;
}

const newCommand = (): Command => ({ words: [], redirects: [], stdin: '', masked: false });

/** Index just after the parenthesis that closes the one at `start`. */
function closeParen(script: string, start: number): number {
  let depth = 0;
  let quote = '';
  for (let i = start; i < script.length; i++) {
    const char = script[i] ?? '';
    if (quote) {
      if (char === quote) quote = '';
    } else if (char === '"' || char === "'") quote = char;
    else if (char === '(') depth++;
    else if (char === ')' && --depth === 0) return i + 1;
  }
  return script.length;
}

export function parseShell(script: string, shell: Shell, depth = 0): Command[] {
  const commands: Command[] = [];
  const nested: Command[] = [];
  /** Commands followed by `&&`: when the whole line succeeds, they succeeded too. */
  const conditional = new Set<Command>();
  const escape = shell === 'bash' ? '\\' : '`';
  let command = newCommand();
  let word: Word | undefined;
  let redirect: { append: boolean } | 'input' | undefined;
  let heredocs: { command: Command; end: string }[] = [];
  let i = 0;

  const add = (text: string, expands = true) => {
    word ??= { text: '', expandable: '' };
    word.text += text;
    if (expands) word.expandable += text;
  };
  const endWord = () => {
    if (!word) return;
    if (redirect === 'input') redirect = undefined;
    else if (redirect) {
      command.redirects.push({ append: redirect.append, target: word.text });
      redirect = undefined;
    } else command.words.push(word);
    word = undefined;
  };
  const endCommand = (pipe = false, and = false) => {
    endWord();
    redirect = undefined;
    if (command.words.length === 0 && command.redirects.length === 0) return;
    commands.push(command);
    const next = newCommand();
    if (pipe) command.next = next;
    if (and) conditional.add(command);
    command.masked = true;
    command = next;
  };
  const substitution = (inner: string) => {
    if (depth < 5) nested.push(...parseShell(inner, shell, depth + 1));
  };

  while (i < script.length) {
    const char = script[i] ?? '';
    const rest = script.slice(i);

    if (shell === 'powershell' && !word) {
      const hereString = /^@(['"])\r?\n([\s\S]*?)\r?\n\1@/.exec(rest);
      if (hereString) {
        add(hereString[2] ?? '', hereString[1] === '"');
        i += hereString[0].length;
        continue;
      }
    }
    if (char === escape && i + 1 < script.length) {
      const next = script[i + 1] ?? '';
      if (next === '\r' && script[i + 2] === '\n') i++;
      else if (next !== '\n') add(next, false);
      i += 2;
    } else if (char === "'") {
      const end = script.indexOf("'", i + 1);
      const stop = end < 0 ? script.length : end;
      add(script.slice(i + 1, stop), false);
      i = stop + 1;
    } else if (char === '"') {
      add('');
      i++;
      while (i < script.length && script[i] !== '"') {
        const inner = script[i] ?? '';
        if (inner === escape && i + 1 < script.length) {
          const next = script[i + 1] ?? '';
          // Inside double quotes, Bash keeps the backslash before ordinary characters.
          add(shell === 'powershell' || /["\\$`\n]/.test(next) ? next : inner + next, false);
          i += 2;
        } else if (inner === '$' && script[i + 1] === '(') {
          const end = closeParen(script, i + 1);
          substitution(script.slice(i + 2, end - 1));
          add(script.slice(i, end));
          i = end;
        } else if (inner === '`' && shell === 'bash') {
          const end = script.indexOf('`', i + 1);
          const stop = end < 0 ? script.length : end;
          substitution(script.slice(i + 1, stop));
          add(script.slice(i, stop + 1));
          i = stop + 1;
        } else {
          add(inner);
          i++;
        }
      }
      i++;
    } else if (char === '$' && script[i + 1] === '(') {
      const end = closeParen(script, i + 1);
      substitution(script.slice(i + 2, end - 1));
      add(script.slice(i, end));
      i = end;
    } else if (char === '`' && shell === 'bash') {
      const end = script.indexOf('`', i + 1);
      const stop = end < 0 ? script.length : end;
      substitution(script.slice(i + 1, stop));
      add(script.slice(i, stop + 1));
      i = stop + 1;
    } else if (char === '#' && !word) {
      const end = script.indexOf('\n', i);
      i = end < 0 ? script.length : end;
    } else if (shell === 'bash' && /^<<-?\s*(["']?)([\w-]+)\1/.test(rest) && !rest.startsWith('<<<')) {
      const [all, , end = ''] = /^<<-?\s*(["']?)([\w-]+)\1/.exec(rest) ?? [''];
      endWord();
      heredocs.push({ command, end });
      i += all.length;
    } else if (char === '>' || (char === '&' && script[i + 1] === '>')) {
      // The digit of `2>` belongs to the redirect.
      if (word && /^\d$/.test(word.text)) word = undefined;
      endWord();
      const operator = /^&?>>?/.exec(rest)?.[0] ?? '>';
      i += operator.length;
      const duplicate = /^&(\d|-)/.exec(script.slice(i));
      if (duplicate) i += duplicate[0].length;
      else redirect = { append: operator.endsWith('>>') };
    } else if (char === '<') {
      endWord();
      while (script[i] === '<') i++;
      redirect = 'input';
    } else if (char === '\n') {
      endCommand();
      i++;
      for (const heredoc of heredocs) {
        const body: string[] = [];
        while (i < script.length) {
          const lineEnd = script.indexOf('\n', i);
          const line = script.slice(i, lineEnd < 0 ? script.length : lineEnd);
          i = lineEnd < 0 ? script.length : lineEnd + 1;
          if (line.trim() === heredoc.end) break;
          body.push(line);
        }
        heredoc.command.stdin = body.join('\n');
      }
      heredocs = [];
    } else if (char === ';') {
      endCommand();
      i++;
    } else if (char === '&' || char === '|') {
      const double = script[i + 1] === char;
      endCommand(char === '|' && !double, char === '&' && double);
      i += double || rest.startsWith('|&') ? 2 : 1;
    } else if (char === '(' || char === ')') {
      endCommand();
      i++;
    } else if ((char === '{' || char === '}') && (shell === 'powershell' ? !/[$@]$/.test(word?.text ?? '') : !word && /^[{}](\s|;|$)/.test(rest))) {
      endCommand();
      i++;
    } else if (/\s/.test(char)) {
      endWord();
      i++;
    } else {
      add(char);
      i++;
    }
  }
  endCommand();
  const last = commands.at(-1);
  if (last) last.masked = false;
  for (let n = commands.length - 2; n >= 0; n--) {
    const item = commands[n];
    if (item && conditional.has(item)) item.masked = commands[n + 1]?.masked ?? false;
  }
  return [...commands, ...nested.map((item) => ({ ...item, masked: true }))];
}
