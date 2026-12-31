// Checks the library's structure and links. Usage: node scripts/validate.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = (...p) => path.join(root, ...p);
const read = (...p) => fs.readFileSync(at(...p), 'utf8');
let failed = 0;
const check = (name, problems) => {
  if (problems.length) failed++;
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}${problems.map((p) => `\n       - ${p}`).join('')}`);
};

const master = read('SKILL.md');
const inventory = read('INVENTORY.md');
const skills = fs.readdirSync(at('skills'));
const list = (dir) => fs.readdirSync(at(dir)).filter((f) => f.endsWith('.md'));
const ticked = [...master.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
// Table cells name specialists as bare kebab-case words.
const tableNames = master.split('\n').filter((l) => l.startsWith('|'))
  .flatMap((l) => [...l.matchAll(/`([a-z0-9]+(?:-[a-z0-9]+)+)`/g)].map((m) => m[1]));

check('required files exist', ['SKILL.md', 'README.md', 'INVENTORY.md', 'skills', 'knowledge', 'templates']
  .filter((f) => !fs.existsSync(at(f))));
check('SKILL.md has name "apis" and a description of at most 1024 characters', [
  /^---\r?\nname: apis\r?\n/.test(master) ? '' : 'name',
  (master.match(/^description: (.*)$/m)?.[1].length ?? 9999) <= 1024 ? '' : 'description',
].filter(Boolean));
check('no plugin manifest (it would turn /apis into /apis:<skill>)',
  fs.existsSync(at('.claude-plugin')) ? ['.claude-plugin exists'] : []);
check('every skill folder has a SKILL.md with a name',
  skills.filter((s) => !fs.existsSync(at('skills', s, 'SKILL.md')) || !/^name:/m.test(read('skills', s, 'SKILL.md'))));
check('every specialist named in SKILL.md is installed', [...new Set(tableNames)].filter((n) => !skills.includes(n)));
check('every installed skill can be selected from SKILL.md', skills.filter((s) => !ticked.includes(s)));
check('every installed skill is in INVENTORY.md', skills.filter((s) => !inventory.includes(`(skills/${s}/SKILL.md)`)));
check('no empty-template skills', skills.filter((s) => read('skills', s, 'SKILL.md').includes('Adapt this pattern to your specific use case')));
check('every knowledge file and template is used by SKILL.md',
  [...list('knowledge'), ...list('templates')].filter((f) => !master.includes(f)));

const broken = [];
for (const f of ['SKILL.md', 'README.md', 'INVENTORY.md', ...list('knowledge').map((k) => `knowledge/${k}`), ...list('templates').map((t) => `templates/${t}`)]) {
  const text = read(f);
  const refs = [
    ...[...text.matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g)].map((m) => [m[1], at(path.dirname(f))]),
    ...[...text.matchAll(/`(\.\.\/SKILL\.md)`/g)].map((m) => [m[1], at(path.dirname(f))]),
    ...[...text.matchAll(/`((?:knowledge|templates|skills|scripts)\/[\w./-]+)`/g)].map((m) => [m[1], root]),
    ...(f === 'SKILL.md' ? [...text.matchAll(/`([a-z-]+\.md)`/g)].map((m) => [m[1], at('knowledge')]) : []),
  ];
  for (const [ref, base] of refs) if (!fs.existsSync(path.resolve(base, ref))) broken.push(`${f}: ${ref}`);
}
check('links and paths resolve', broken);

console.log(`\n${skills.length} skills, ${list('knowledge').length} knowledge files, ${list('templates').length} templates. ${failed ? `${failed} check(s) failed` : 'All checks passed'}.`);
process.exit(failed ? 1 : 0);
