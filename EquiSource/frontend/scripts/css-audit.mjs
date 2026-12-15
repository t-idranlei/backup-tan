// css-audit.mjs — find missing, unused and duplicated CSS classes. No dependencies.
// Usage: node css-audit.mjs [srcDir=src]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.argv[2] ?? 'src';
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (f === 'node_modules' || f.startsWith('.')) return [];
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const files = walk(root);
const cssFiles = files.filter((f) => f.endsWith('.css'));
const codeFiles = files.filter((f) => /\.(tsx|jsx|ts|js|vue|html|php)$/.test(f));

// 1. Classes defined in CSS, and which files define each simple ".name {" rule
const defined = new Set();
const homes = new Map(); // class -> Set(files) for rules whose selector is exactly ".name"
for (const f of cssFiles) {
  const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/\.((?:[a-zA-Z_][\w-]*)(?:\\:[\w-]+)*)/g)) {
    defined.add(m[1].replace(/\\:/g, ':'));
  }
  const atTop = css.replace(/@media[^{]*\{([\s\S]*?\})\s*\}/g, ''); // ignore media-query overrides
  for (const m of atTop.matchAll(/(^|\})\s*\.([\w-]+(?:\\:[\w-]+)*)\s*\{/g)) {
    const c = m[2].replace(/\\:/g, ':');
    if (!homes.has(c)) homes.set(c, new Set());
    homes.get(c).add(relative(root, f));
  }
}

// 2. Classes used in markup: string literals inside className="…" / className={…} / class="…"
const used = new Map(); // class -> first file:line
const code = codeFiles.map((f) => [f, readFileSync(f, 'utf8')]);
for (const [f, src] of code) {
  for (const m of src.matchAll(/\b(?:className|class)\s*=\s*(\{|"|')/g)) {
    let body;
    if (m[1] === '{') {
      let depth = 1, i = m.index + m[0].length;
      while (i < src.length && depth) { if (src[i] === '{') depth++; else if (src[i] === '}') depth--; i++; }
      body = src.slice(m.index + m[0].length, i - 1);
    } else {
      const end = src.indexOf(m[1], m.index + m[0].length);
      body = m[1] + src.slice(m.index + m[0].length, end) + m[1];
    }
    for (const lit of body.matchAll(/(["'`])((?:(?!\1).)*)\1/g)) {
      for (const tok of lit[2].replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)) {
        if (!/^[a-zA-Z][\w:-]*$/.test(tok) || /-$/.test(tok)) continue; // skip "badge-" prefixes
        if (!used.has(tok)) used.set(tok, `${relative(root, f)}:${src.slice(0, m.index).split('\n').length}`);
      }
    }
  }
}

const allCode = code.map(([, s]) => s).join('\n');
const appearsInCode = (c) => new RegExp(`(^|[^\\w-])${c.replace(/[:]/g, '\\:')}([^\\w-]|$)`).test(allCode);

const missing = [...used].filter(([c]) => !defined.has(c));
const unused = [...defined].filter((c) => !appearsInCode(c)).sort();
const dupes = [...homes].filter(([, s]) => s.size > 1);

console.log(`\nUSED BUT NOT DEFINED (${missing.length}) — these classes do nothing:`);
missing.forEach(([c, at]) => console.log(`  ${c.padEnd(28)} ${at}`));
console.log(`\nDEFINED BUT NOT USED (${unused.length}) — dead CSS, or built dynamically (check before deleting):`);
console.log('  ' + (unused.join(', ') || '-'));
console.log(`\nDEFINED IN MORE THAN ONE FILE (${dupes.length}) — pick one home:`);
dupes.forEach(([c, s]) => console.log(`  .${c.padEnd(27)} ${[...s].join(', ')}`));
console.log('');
