// One-off migration: split the single inline game script into ES modules under public/src/.
//
// What it guarantees:
//   * every function keeps its body; duplicate definitions lose all but the one that was live
//   * "wrapper" patches (name=(function(orig){...})(name)) become ordinary functions
//   * top-level statements that DO something (not declarations) run in exactly the original
//     order, as named setup steps called from main.js
//   * variables written from more than one module move onto the shared `game` object
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { parse } from '@babel/parser';
import _traverse from '@babel/traverse';
import _generate from '@babel/generator';
import * as t from '@babel/types';
import prettier from 'prettier';
import { RANGES, NAME_HOME, STEP_NAMES, STATE_NAME } from './plan.mjs';

const traverse = _traverse.default, generate = _generate.default;
const OUT = 'public/src';
const LINE0 = 244; // inline script starts on this line of the old index.html
let code = readFileSync('tools/migrate/game.js', 'utf8');

// --- manual pre-fix: two different functions were both called drawLife --------------------
code = code.replace('function drawLife(g,x,y,s)', 'function drawLifeLeaf(g,x,y,s)').replace('draw:drawLife', 'draw:drawLifeLeaf');

const ast = parse(code, { sourceType: 'script' });
const body = ast.program.body;
const lineOf = (n) => n.loc.start.line + LINE0;
const homeByLine = (line) => { let m = null; for (const [from, mod] of RANGES) if (line >= from) m = mod; return m; };
for (const n of body) n._mod = homeByLine(lineOf(n));

// --- 1. duplicates: in a classic script the LAST function declaration wins ----------------
const lastDecl = new Map();
body.forEach((n, i) => { if (t.isFunctionDeclaration(n)) lastDecl.set(n.id.name, i); });
const dropped = [];
for (let i = body.length - 1; i >= 0; i--) {
  const n = body[i];
  if (t.isFunctionDeclaration(n) && lastDecl.get(n.id.name) !== i) { dropped.push(`${n.id.name}@${lineOf(n)}`); body.splice(i, 1); }
}

// --- 2. fold wrappers into plain functions -------------------------------------------------
const declOf = (name) => body.find((n) => t.isFunctionDeclaration(n) && n.id.name === name);
const taken = new Set(body.filter((n) => t.isFunctionDeclaration(n)).map((n) => n.id.name));
const folded = [];
for (let i = 0; i < body.length; i++) {
  const n = body[i];
  if (!t.isExpressionStatement(n) || !t.isAssignmentExpression(n.expression, { operator: '=' })) continue;
  const { left, right } = n.expression;
  if (!t.isIdentifier(left) || !t.isCallExpression(right) || !t.isFunctionExpression(right.callee)) continue;
  const outer = right.callee;
  if (outer.params.length !== 1 || right.arguments.length !== 1 || !t.isIdentifier(right.arguments[0], { name: left.name })) continue;
  const ret = outer.body.body.length === 1 && outer.body.body[0];
  if (!t.isReturnStatement(ret) || !t.isFunctionExpression(ret.argument)) throw new Error('odd wrapper ' + left.name);
  const orig = declOf(left.name);
  if (!orig) throw new Error('wrapper without function: ' + left.name);
  let core = left.name + 'Core';
  while (taken.has(core)) core += '2';
  taken.add(core);
  orig.id.name = core;
  const inner = ret.argument, param = outer.params[0].name;
  const fn = t.functionDeclaration(t.identifier(left.name), inner.params, inner.body);
  fn._mod = NAME_HOME[left.name] || orig._mod;
  fn._renameOrig = [param, core];
  fn.leadingComments = n.leadingComments;
  body[i] = fn;
  folded.push(`${left.name} (core: ${core})`);
}

// --- 3. scope analysis ---------------------------------------------------------------------
let program;
traverse(ast, { Program(p) { program = p; p.stop(); } });
// rename `orig` inside folded wrappers
program.get('body').forEach((p) => {
  const r = p.node._renameOrig; if (!r) return;
  p.scope.crawl();
  p.traverse({ Identifier(q) { if (q.node.name === r[0] && q.isReferencedIdentifier() && !q.scope.getBinding(r[0])) q.node.name = r[1]; } });
  if (p.scope.hasOwnBinding(r[0])) throw new Error('wrapper redeclares ' + r[0]);
});
program.scope.crawl();

for (const n of body) {
  const names = t.isFunctionDeclaration(n) ? [n.id.name] : t.isVariableDeclaration(n) ? n.declarations.map((d) => d.id.name) : [];
  for (const nm of names) if (NAME_HOME[nm]) n._mod = NAME_HOME[nm];
}
const topOf = (path) => { let p = path; while (p.parentPath && !p.parentPath.isProgram()) p = p.parentPath; return p.node; };
const bindings = program.scope.bindings;
const home = {};
for (const [name, b] of Object.entries(bindings)) home[name] = topOf(b.path)._mod;

// --- 4. shared mutable state -> game.* -----------------------------------------------------
if (STATE_NAME in bindings) throw new Error(STATE_NAME + ' already used');
let clash = false;
traverse(ast, { Scope(p) { if (p.scope.hasOwnBinding(STATE_NAME)) clash = true; } });
if (clash) throw new Error(`a local variable is called ${STATE_NAME}`);
const stateVars = [];
for (const [name, b] of Object.entries(bindings)) {
  if (b.kind !== 'let' && b.kind !== 'var') { if (b.kind === 'hoisted' && b.constantViolations.length) console.log('WARN function reassigned:', name); continue; }
  const writers = new Set(b.constantViolations.map((v) => topOf(v)._mod));
  if ([...writers].some((m) => m !== home[name])) stateVars.push(name);
}
const member = (name) => t.memberExpression(t.identifier(STATE_NAME), t.identifier(name));
for (const name of stateVars) {
  const b = bindings[name];
  for (const ref of b.referencePaths) {
    if (ref.parentPath.isObjectProperty({ shorthand: true }) && ref.key === 'value') ref.parent.shorthand = false;
    ref.replaceWith(member(name));
  }
  for (const v of b.constantViolations) {
    const fix = (p) => {
      if (p.isIdentifier({ name }) && p.scope.getBinding(name) === b) { if (p.parentPath.isObjectProperty({ shorthand: true })) p.parent.shorthand = false; p.replaceWith(member(name)); }
      else if (p.isIdentifier() || p.isMemberExpression()) return;
      else p.traverse({ Identifier(q) { if (q.node.name === name && q.scope.getBinding(name) === b && (q.isReferencedIdentifier() || q.isBindingIdentifier() || q.parentPath.isAssignmentPattern() || true) && !(q.parentPath.isMemberExpression() && q.key === 'property' && !q.parent.computed) && !(q.parentPath.isObjectProperty() && q.key === 'key' && !q.parent.computed)) { if (q.parentPath.isObjectProperty({ shorthand: true })) q.parent.shorthand = false; q.replaceWith(member(name)); q.skip(); } } });
    };
    if (v.isAssignmentExpression()) fix(v.get('left'));
    else if (v.isUpdateExpression()) fix(v.get('argument'));
    else if (v.isForXStatement()) fix(v.get('left'));
    else if (v.isVariableDeclarator()) { /* the declaration itself */ }
    else throw new Error('unhandled write to ' + name + ': ' + v.type);
  }
}
const stateInit = {};
const isLiteral = (n) => t.isLiteral(n) && !t.isTemplateLiteral(n) || (t.isUnaryExpression(n) && isLiteral(n.argument)) || (t.isArrayExpression(n) && n.elements.every(isLiteral)) || (t.isObjectExpression(n) && n.properties.every((q) => t.isObjectProperty(q) && !q.computed && isLiteral(q.value)));
// drop the declarations of state vars; keep initialisers as ordered assignments
for (let i = 0; i < body.length; i++) {
  const n = body[i];
  if (!t.isVariableDeclaration(n)) continue;
  const keep = [], out = [];
  for (const d of n.declarations) {
    if (!stateVars.includes(d.id.name)) { keep.push(d); continue; }
    if (d.init && isLiteral(d.init)) { stateInit[d.id.name] = generate(d.init).code; continue; }
    if (d.init) { const s = t.expressionStatement(t.assignmentExpression('=', member(d.id.name), d.init)); s._mod = n._mod; out.push(s); }
  }
  if (keep.length === n.declarations.length) continue;
  n.declarations = keep;
  const repl = [...(keep.length ? [n] : []), ...out];
  if (!keep.length && repl.length) repl[0].leadingComments = n.leadingComments;
  body.splice(i, 1, ...repl); i += repl.length - 1;
}
program.scope.crawl();

// --- 5. declarations whose initialiser needs something not ready at import time ------------
// Kept simple and safe: an initialiser that RUNS code (a direct call, `new`, or a read of
// another module's variable) is turned into `let x;` plus an ordered assignment.
const isDecl = (n) => t.isFunctionDeclaration(n) || t.isVariableDeclaration(n);
const demoted = [];
// document.getElementById(...), Math.min(...), /x/.test(navigator.userAgent): browser built-ins are always ready.
function safeCall(p) {
  let c = p.node.callee;
  if (!t.isMemberExpression(c)) return false;
  while (t.isMemberExpression(c) || t.isCallExpression(c)) c = t.isMemberExpression(c) ? c.object : c.callee;
  if (t.isRegExpLiteral(c) || t.isStringLiteral(c) || t.isArrayExpression(c)) return true;
  if (t.isIdentifier(c) && ['C'].includes(c.name)) return true;
  return t.isIdentifier(c) && !p.scope.hasBinding(c.name) && ['document', 'Math', 'Object', 'Array', 'JSON', 'navigator', 'location', 'performance', 'Number', 'String'].includes(c.name);
}
function directNeeds(initPath, selfMod) {
  if (initPath.isFunction()) return false;
  let risky = false;
  initPath.traverse({
    Function(p) { p.skip(); },
    CallExpression(p) { if (!safeCall(p)) risky = true; },
    NewExpression() { risky = true; },
    TaggedTemplateExpression() { risky = true; },
    Identifier(p) {
      if (!p.isReferencedIdentifier()) return;
      const b = p.scope.getBinding(p.node.name);
      if (!b || b.scope !== program.scope) { if (p.node.name === STATE_NAME) risky = true; return; }
      if (b.kind === 'hoisted') return;                      // functions are always ready
      if (home[p.node.name] !== selfMod) risky = true;       // another module's variable
      if (demoted.includes(p.node.name)) risky = true;
    },
  });
  if ((initPath.isCallExpression() && !safeCall(initPath)) || initPath.isNewExpression()) risky = true;
  return risky;
}
let changed = true;
while (changed) {
  changed = false;
  for (const p of program.get('body')) {
    if (!p.isVariableDeclaration()) continue;
    for (const d of p.get('declarations')) {
      const name = d.node.id.name;
      if (!d.node.init || demoted.includes(name)) continue;
      if (directNeeds(d.get('init'), p.node._mod)) { demoted.push(name); changed = true; }
    }
  }
}
for (let i = 0; i < body.length; i++) {
  const n = body[i];
  if (!t.isVariableDeclaration(n) || !n.declarations.some((d) => demoted.includes(d.id.name))) continue;
  const out = [];
  let run = [];
  const flush = () => { if (run.length) { const v = t.variableDeclaration(n.kind, run); v._mod = n._mod; out.push(v); run = []; } };
  for (const d of n.declarations) {
    if (!demoted.includes(d.id.name)) { run.push(d); continue; }
    flush();
    const v = t.variableDeclaration('let', [t.variableDeclarator(t.identifier(d.id.name))]); v._mod = n._mod; out.push(v);
    const s = t.expressionStatement(t.assignmentExpression('=', t.identifier(d.id.name), d.init)); s._mod = n._mod; out.push(s);
  }
  flush();
  out[0].leadingComments = n.leadingComments;
  body.splice(i, 1, ...out); i += out.length - 1;
}
program.scope.crawl();

// --- 6. setup steps: every non-declaration statement, in original order --------------------
const steps = [];
for (const n of body) {
  if (isDecl(n)) continue;
  const last = steps[steps.length - 1];
  if (last && last.mod === n._mod) last.nodes.push(n);
  else steps.push({ mod: n._mod, nodes: [n] });
}
steps.forEach((s, i) => {
  s.name = STEP_NAMES[i] || `setup${i + 1}`;
  s.fn = t.functionDeclaration(t.identifier(s.name), [], t.blockStatement(s.nodes));
  s.fn._mod = s.mod; s.fn._step = true;
});
const stepOfNode = new Map();
for (const s of steps) for (const n of s.nodes) stepOfNode.set(n, s);

// --- 7. who uses what ----------------------------------------------------------------------
const mods = {};
const modOf = (m) => (mods[m] ||= { name: m, nodes: [], imports: {}, exports: new Set(), usesState: false });
const emitted = new Set();
for (const n of body) {
  const m = modOf(n._mod);
  if (isDecl(n)) m.nodes.push(n);
  else { const s = stepOfNode.get(n); if (!emitted.has(s)) { emitted.add(s); m.nodes.push(s.fn); m.exports.add(s.name); } }
}
const fresh = program.scope.bindings;
for (const [name, b] of Object.entries(fresh)) {
  const h = topOf(b.path)._mod;
  home[name] = h;
  for (const ref of [...b.referencePaths, ...b.constantViolations]) {
    const m = topOf(ref)._mod;
    if (m === h) continue;
    if (b.constantViolations.includes(ref) && !ref.isVariableDeclarator()) throw new Error(`still written across modules: ${name} (${h} <- ${m})`);
    modOf(h).exports.add(name);
    (modOf(m).imports[h] ||= new Set()).add(name);
  }
}
traverse(ast, { Identifier(p) { if (p.node.name === STATE_NAME && p.isReferencedIdentifier()) modOf(topOf(p)._mod).usesState = true; } });

// names the HTML (inline handlers) and the 3-D module still reach through `window`
const html = readFileSync('public/index.html', 'utf8') + code;
const handlerText = [...html.matchAll(/\bon[a-z]+=\\?["']([^"']*)["']/g)].map((m) => m[1].replace(/\$\{[^}]*\}/g, ' ')).join(' ');
const wildText = readFileSync('public/wild.js', 'utf8');
const wanted = new Set([...handlerText.matchAll(/[A-Za-z_$][\w$]*/g)].map((m) => m[0]));
for (const extra of ['startWild', 'startLevel', 'show']) wanted.add(extra);
for (const m of wildText.matchAll(/window\.([A-Za-z_$][\w$]*)/g)) wanted.add(m[1]);
const bridge = [...wanted].filter((n) => n in fresh).sort();
const bridgeState = [...wanted].filter((n) => stateVars.includes(n));
bridge.forEach((n) => modOf(home[n]).exports.add(n));

// --- 8. write files ------------------------------------------------------------------------
const rel = (from, to) => { let r = posix.relative(posix.dirname(from), to); if (!r.startsWith('.')) r = './' + r; return r + '.js'; };
const order = Object.keys(mods);
rmSync(OUT, { recursive: true, force: true });
const fmt = (src) => prettier.format(src, { parser: 'babel', printWidth: 110, singleQuote: true });
for (const m of Object.values(mods)) {
  const lines = [];
  if (m.usesState) lines.push(`import { ${STATE_NAME} } from '${rel(m.name, 'core/state')}';`);
  for (const from of order) if (m.imports[from]) lines.push(`import { ${[...m.imports[from]].sort().join(', ')} } from '${rel(m.name, from)}';`);
  lines.push('');
  for (const n of m.nodes) {
    let src = generate(n, { comments: true }).code;
    const names = t.isFunctionDeclaration(n) ? [n.id.name] : n.declarations.map((d) => d.id.name);
    if (names.some((x) => m.exports.has(x))) src = 'export ' + src;
    lines.push(src, '');
  }
  const file = join(OUT, m.name + '.js');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, await fmt(lines.join('\n')));
}
writeFileSync(join(OUT, 'core/state.js'), await fmt(
  `// Everything that changes while the game runs and is shared between modules.\n` +
  `export const ${STATE_NAME} = {\n${stateVars.map((v) => `  ${v}: ${stateInit[v] ?? 'undefined'},`).join('\n')}\n};\n`));

const main = [];
const allNames = {};
const need = (name) => { (allNames[home[name]] ||= new Set()).add(name); };
bridge.forEach(need);
steps.forEach((s) => { (allNames[s.mod] ||= new Set()).add(s.name); });
main.push(`import { ${STATE_NAME} } from './core/state.js';`);
for (const from of order) if (allNames[from]) main.push(`import { ${[...allNames[from]].sort().join(', ')} } from './${from}.js';`);
const live = bridge.filter((n) => fresh[n].kind === 'let'), fixed = bridge.filter((n) => fresh[n].kind !== 'let');
main.push('',
  '// Buttons in the page markup, and the 3-D flight module, reach these by name.',
  `Object.assign(window, { ${fixed.join(', ')} });`,
  ...live.map((n) => `Object.defineProperty(window, '${n}', { get: () => ${n} });`),
  ...bridgeState.map((n) => `Object.defineProperty(window, '${n}', { get: () => ${STATE_NAME}.${n}, set: (v) => { ${STATE_NAME}.${n} = v; } });`),
  '', '// Start-up. The order matters: each step may rely on the ones before it.', ...steps.map((s) => `${s.name}();`));
writeFileSync(join(OUT, 'main.js'), await fmt(main.join('\n')));

console.log('dropped duplicates:', dropped.length, dropped.join(' '));
console.log('folded wrappers:', folded.length);
console.log('state vars:', stateVars.join(' '));
console.log('demoted to ordered assignment:', demoted.join(' '));
console.log('window bridge:', bridge.join(' '), '| state:', bridgeState.join(' '));
console.log('setup steps:');
steps.forEach((s, i) => console.log(`  ${i} ${s.mod}.${s.name}: ${s.nodes.map((n) => generate(n).code.slice(0, 46).replace(/\s+/g, ' ')).join(' | ').slice(0, 170)}`));
console.log('modules:');
for (const m of Object.values(mods)) console.log(`  ${m.name}: ${m.nodes.length} items`);
