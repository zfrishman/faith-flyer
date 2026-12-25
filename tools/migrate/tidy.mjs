// One-off: remove the unused variables the linter reports and empty `if` blocks left by old patches.
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import _generate from '@babel/generator';
import prettier from 'prettier';
const traverse = _traverse.default, generate = _generate.default;
let report;
try { report = execSync('npx eslint public/src -f json', { encoding: 'utf8', maxBuffer: 1 << 26 }); } catch (e) { report = e.stdout; }
for (const r of JSON.parse(report)) {
  if (!r.messages.length) continue;
  const dead = new Map(r.messages.filter((m) => m.ruleId === 'no-unused-vars').map((m) => [m.message.match(/'([^']+)'/)[1] + '@' + m.line, 1]));
  const ast = parse(readFileSync(r.filePath, 'utf8'), { sourceType: 'module' });
  const names = new Set([...dead.keys()].map((k) => k.split('@')[0]));
  traverse(ast, {
    IfStatement(p) {
      const c = p.node.consequent;
      if (p.node.alternate || c.type !== 'BlockStatement' || c.body.length) return;
      let pure = true;
      p.get('test').traverse({ CallExpression(q) { if (q.node.callee.type !== 'MemberExpression' || q.node.callee.property.name !== 'some') pure = false; }, AssignmentExpression() { pure = false; }, UpdateExpression() { pure = false; } });
      if (pure) p.remove();
    },
    VariableDeclarator(p) {
      const id = p.node.id;
      if (id.type !== 'Identifier' || !dead.has(id.name + '@' + id.loc.start.line)) return;
      const b = p.scope.getBinding(id.name);
      for (const v of b.constantViolations) if (v.isAssignmentExpression() && v.parentPath.isExpressionStatement()) v.parentPath.remove();
      p.remove();
    },
  });
  writeFileSync(r.filePath, await prettier.format(generate(ast, { comments: true }).code, { parser: 'babel', printWidth: 110, singleQuote: true }));
  console.log(r.filePath.split('src')[1], [...names].join(' '));
}
