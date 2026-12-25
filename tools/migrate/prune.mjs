// One-off: delete functions and imports nothing uses, repeating until nothing more falls out.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';
import { parse } from '@babel/parser';
import _generate from '@babel/generator';
import prettier from 'prettier';
const generate = _generate.default;
const walk = (d) => readdirSync(d).flatMap((n) => { const f = join(d, n); return statSync(f).isDirectory() ? walk(f) : f.endsWith('.js') ? [f] : []; });
const fmt = (src) => prettier.format(src, { parser: 'babel', printWidth: 110, singleQuote: true });
const removed = [];
for (let round = 0; round < 12; round++) {
  const files = walk('public/src');
  // 1. un-export anything no other module imports
  const imported = new Set();
  const asts = {};
  for (const f of files) {
    asts[f] = parse(readFileSync(f, 'utf8'), { sourceType: 'module' });
    for (const n of asts[f].program.body) if (n.type === 'ImportDeclaration') for (const s of n.specifiers) if (s.imported) imported.add(s.imported.name);
  }
  for (const f of files) {
    let touched = false;
    const body = asts[f].program.body;
    for (let i = 0; i < body.length; i++) {
      const n = body[i];
      if (n.type !== 'ExportNamedDeclaration' || !n.declaration) continue;
      const names = n.declaration.type === 'FunctionDeclaration' ? [n.declaration.id.name] : n.declaration.declarations.map((d) => d.id.name);
      if (names.some((x) => imported.has(x))) continue;
      n.declaration.leadingComments = n.leadingComments; body[i] = n.declaration; touched = true;
    }
    if (touched) writeFileSync(f, await fmt(generate(asts[f], { comments: true }).code));
  }
  // 2. ask the linter what is unused
  let report;
  try { report = execSync('npx eslint public/src -f json', { encoding: 'utf8', maxBuffer: 1 << 26 }); } catch (e) { report = e.stdout; }
  let any = false;
  for (const r of JSON.parse(report)) {
    const dead = new Set(r.messages.filter((m) => m.ruleId === 'no-unused-vars' && /is defined but never used/.test(m.message)).map((m) => m.message.match(/'([^']+)'/)[1]));
    if (!dead.size) continue;
    const ast = parse(readFileSync(r.filePath, 'utf8'), { sourceType: 'module' });
    const before = ast.program.body.length;
    ast.program.body = ast.program.body.filter((n) => {
      if (n.type === 'FunctionDeclaration' && dead.has(n.id.name)) { removed.push(n.id.name); any = true; return false; }
      if (n.type === 'ImportDeclaration') { const k = n.specifiers.length; n.specifiers = n.specifiers.filter((s) => !dead.has(s.local.name)); if (n.specifiers.length !== k) any = true; return n.specifiers.length > 0; }
      return true;
    });
    writeFileSync(r.filePath, await fmt(generate(ast, { comments: true }).code));
  }
  if (!any) break;
}
console.log('removed functions:', removed.length, removed.join(' '));
