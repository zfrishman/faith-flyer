// One-off survey of the inline game script: what lives at the top level, and where.
import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
const traverse = _traverse.default;
const html = readFileSync('public/index.html', 'utf8');
const start = html.indexOf('<script>') + 8, end = html.indexOf('</script>', start);
const code = html.slice(start, end);
writeFileSync('tools/migrate/game.js', code);
const ast = parse(code, { sourceType: 'script' });
const rows = [];
for (const n of ast.program.body) {
  let kind = n.type, names = '';
  if (n.type === 'FunctionDeclaration') { kind = 'fn'; names = n.id.name; }
  else if (n.type === 'VariableDeclaration') { kind = n.kind; names = n.declarations.map(d => d.id.name || code.slice(d.id.start, d.id.end)).join(','); }
  else if (n.type === 'ExpressionStatement') { kind = 'expr'; names = code.slice(n.start, Math.min(n.end, n.start + 70)).replace(/\s+/g, ' '); }
  else names = code.slice(n.start, Math.min(n.end, n.start + 70)).replace(/\s+/g, ' ');
  rows.push(`${n.loc.start.line + 244}\t${n.end - n.start}\t${kind}\t${names}`);
}
writeFileSync('tools/migrate/survey.txt', rows.join('\n'));
// strict-mode hazards
const issues = [];
traverse(ast, {
  AssignmentExpression(p) { const l = p.node.left; if (l.type === 'Identifier' && !p.scope.hasBinding(l.name)) issues.push(`implicit global write: ${l.name} @${l.loc.start.line + 244}`); },
  UpdateExpression(p) { const l = p.node.argument; if (l.type === 'Identifier' && !p.scope.hasBinding(l.name)) issues.push(`implicit global update: ${l.name}`); },
  FunctionDeclaration(p) { if (p.parent.type !== 'Program' && p.parentPath.parent.type !== 'FunctionDeclaration' && !['FunctionExpression','ArrowFunctionExpression','ObjectMethod'].includes(p.parentPath.parent.type)) issues.push(`function in block: ${p.node.id.name} @${p.node.loc.start.line + 244}`); },
  ThisExpression(p) { if (!p.getFunctionParent()) issues.push('top-level this'); },
});
console.log(rows.length, 'top-level statements');
console.log([...new Set(issues)].join('\n') || 'no strict-mode hazards found');
