# CSS Rules

House rules for writing CSS in EquiSource and every project after it. They apply to people
and to AI assistants alike. The goal is that anyone can open a stylesheet and know
**where a rule lives, what it's for, and whether it's safe to change.**

If you're using an AI assistant, paste or link the [AI prompt block](#11-rules-for-ai-assistants)
at the start of the session.

---

## 1. File structure and load order

Plain CSS, split into four files, always imported in this order (in `main.tsx` or the app entry):

```ts
import './styles/tokens.css';      // 1. design values only
import './styles/base.css';        // 2. element defaults
import './styles/components.css';  // 3. classes for UI pieces, layout, pages
import './styles/utilities.css';   // 4. one-job helpers — always last
```

| File | What goes in it | What never goes in it |
|---|---|---|
| `tokens.css` | `:root { --blue-600: …; --sp-4: …; }`: colors, spacing, font sizes, radii, shadows, timings, layout sizes | Selectors other than `:root` |
| `base.css` | Bare element selectors: `body`, `h1`, `a`, `button`, `::placeholder`, scrollbars, `.skip-link` | Any `.class` used for layout or looks |
| `components.css` | `.btn`, `.card`, `.topbar`, `.login-*`, `.jd-*`, plus the print rules | Utilities (`.flex`, `.mt-4`) |
| `utilities.css` | Single-purpose helpers: `.flex`, `.items-center`, `.mt-4`, `.text-sm`, `.hidden` | Anything with more than one job |

Utilities load last on purpose: `class="card-header items-start"` should mean the utility wins.

When `components.css` passes about 2,000 lines, split it into a `styles/components/` folder
(`buttons.css`, `forms.css`, …) and import those in the same order. Don't split before then.

## 2. One home per class

- **A class is defined in exactly one file, in exactly one section.** Before adding a class, search for it:
  `grep -rn "\.my-class" src/styles`
- If it already exists, use it or change it there. Don't redefine it somewhere else "to make it work".
- Never append a new block to the bottom of a file with a heading like "Utility Classes for Upload UI".
  Put each rule in the section it belongs to.

## 3. Tokens: no magic numbers

- **Colors, spacing, font sizes, radii, shadows and transitions come from `var(--…)` tokens.**
  `padding: 12px` → `padding: var(--sp-3)`. `color: #2563eb` → `color: var(--blue-600)`.
- If the value you need has no token, **add the token to `tokens.css` first**, then use it.
- Allowed raw values:
  - `#ffffff` / `#000000` for text on brand color and for printed documents
  - fixed component sizes (`height: 40px` on a button, `width: 48px` on an icon)
  - `rgba(…)` overlays on a dark background (topbar, modal backdrop)
  - document/print measurements (`mm`, `pt`-based `calc()`)
- Spacing scale is 4px steps: `--sp-1` 4 · `--sp-2` 8 · `--sp-3` 12 · `--sp-4` 16 · `--sp-5` 20 · `--sp-6` 24 · `--sp-8` 32 · `--sp-10` 40 · `--sp-12` 48 · `--sp-16` 64. Don't use 10px, 14px, 18px.

## 4. Naming

All lowercase, words joined by hyphens. Pattern: **`block-element-modifier`**, with hyphens only (no `__`).

| Kind | Pattern | Examples |
|---|---|---|
| Component | `.name` | `.btn`, `.card`, `.badge`, `.notice` |
| Part of a component | `.name-part` | `.card-header`, `.card-title`, `.stat-tile-value` |
| Variant / size | `.name-variant` | `.btn-primary`, `.btn-sm`, `.badge-success`, `.notice-danger` |
| State | `.active` (or `.is-open`, `.is-loading`) on the same element | `.sidebar-item.active`, `.radio-card.active` |
| Page-specific | `.pagename-part` | `.login-brand`, `.jd-doc-header`, `.mrf-summary` |
| Utility | Tailwind-style short names | `.flex`, `.items-center`, `.mt-4`, `.text-sm` |

- Name by **purpose**, not looks: `.notice-danger`, not `.red-box`.
- Page-specific classes **must** carry the page prefix so it's obvious they're safe to change
  without breaking other screens.
- Don't invent a second name for something that exists (`.form-input` exists, so no `.text-field`).

## 5. Sections and comments

Every stylesheet starts with a **numbered table of contents**, and every section has a header:

```css
/* ── 1.8 Notices (alerts) ──────────────────────────────────────
   Usage: <div class="notice notice-danger">Something went wrong</div>
   Types: notice-info | notice-warning | notice-danger | notice-success */
```

- Component sections include a **usage line** showing the markup and the available variants.
- Comments are **in English** and explain **why**, not what:
  - ✅ `/* Must stay after .form-input so the left padding wins */`
  - ❌ `/* set padding */`
  - ❌ `/* M19: fix */` (ticket numbers mean nothing to the next person; describe the fix)
- When a rule depends on source order or overrides another rule, **say so in a comment**.
- Keep comments true. If you change A4 to Letter, update the comment that says A4.

## 6. Utilities

- Utilities live **only** in `utilities.css`, one property each (or one tightly-linked pair).
- Use Tailwind-style names so they're guessable, but **this is not Tailwind.** A class like
  `uppercase`, `w-full` or `space-y-4` does nothing unless it's defined in `utilities.css`.
  If you use one that doesn't exist, **add it to `utilities.css`** in the right group.
- Don't use more than ~4 utilities on one element. If you need more, make a component class.
- Utilities are for spacing and alignment tweaks. Colors, borders and backgrounds of a
  real UI piece belong in its component class.

## 7. Specificity and overrides

- **Classes only.** No IDs in selectors (`#root` in print rules is the one exception).
- **Max two levels:** `.card .card-title` is fine; `.page .card .header .title span` is not.
- Don't style by element inside components (`.card div`). Give the element a class.
- **No `!important`**, except:
  - `.hidden { display: none !important; }`
  - inside `@media print`
- No inline `style={{ … }}` for fixed looks. Inline styles are only for values computed at
  runtime (a progress-bar width, a user-chosen color). If you see `style={{ gap: 'var(--sp-4)' }}`,
  replace it with a utility class.

## 8. Responsive and print

- Media queries go **at the end of the section they modify**, not in a separate "responsive" file
  or scattered through the middle.
- Use the same breakpoints everywhere: **`900px`** (stack two-column pages) and **`1200px`**
  (stack form + preview layouts). Add a new one only with a reason in a comment.
- Print rules go in **one** `@media print` block at the very end of `components.css`, with a
  comment explaining what is hidden and why.

## 9. Formatting

- 2-space indent, LF line endings (`.gitattributes` and `.prettierrc` enforce this).
- One declaration per line in components. One-line rules are fine **only** for utilities and
  token lists (`.mt-4 { margin-top: var(--sp-4); }`).
- Blank line between rules. Group related rules together.
- Run `npx prettier --write src/styles/components.css` before committing component changes.

## 10. Keep it clean: the audit script

Run this whenever you've added a page or let an AI loose on the styles. It lists:

1. **Used but not defined:** classes in your markup that no stylesheet defines (they do nothing).
2. **Defined but not used:** dead CSS. Check that it isn't built dynamically
   (`` `badge-${status}` ``) before deleting.
3. **Defined in more than one file:** classes that need a single home.

In EquiSource it's already set up: run `npm run css:audit` from `frontend/`.
In a new project, save the script below as `scripts/css-audit.mjs` in the frontend folder and add
`"css:audit": "node scripts/css-audit.mjs src"` to the `scripts` in `package.json`.

<details>
<summary><code>scripts/css-audit.mjs</code> (no dependencies)</summary>

```js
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
```

</details>

Notes:
- A wrapper class with no styles on purpose (e.g. `layout-main`, used only as a grid child) will
  show up as "not defined". That's fine, but prefer not to add class names that do nothing.
- Shared kit variants (`btn-danger`, `avatar-sm`, `badge-pink`) may show as unused. Keep those.
  Delete unused **page-specific** classes (`login-*`, `jd-*`, `mrf-*`).

## 11. Rules for AI assistants

Paste this at the start of any AI-assisted UI session (or reference this file from `CLAUDE.md`):

```text
CSS rules for this project. Follow them for every style change:
1. Plain CSS. No Tailwind, no CSS-in-JS, no new CSS files. Files load in this order:
   tokens.css → base.css → components.css → utilities.css.
2. Before adding any class, grep src/styles for it. Reuse existing classes. Never define
   a class that already exists somewhere else.
3. Put each new rule in its matching numbered section of components.css, never at the
   bottom of the file. Update the table of contents if you add a section.
4. Use var(--…) tokens for color, spacing, font size, radius, shadow, transition.
   If a token is missing, add it to tokens.css first.
5. Name classes block-part-variant with hyphens; page-specific classes get a page prefix.
6. Utility classes (.flex, .mt-4 …) only in utilities.css. If you use a Tailwind-style class
   in markup, make sure it's defined there. Tailwind is NOT installed.
7. No inline style={{}} for static looks, no !important, no IDs, max two selector levels.
8. Media queries at the end of their section; breakpoints 900px and 1200px.
9. Comments in English, explaining why; add a usage line for new components.
10. When done, run `npm run css:audit` (in the frontend folder) and fix anything under
    "USED BUT NOT DEFINED" or "DEFINED IN MORE THAN ONE FILE".
```

## 12. Pre-commit checklist

- [ ] New classes are in the right file and section, with a usage comment for new components
- [ ] No hard-coded colors or spacing (search the diff for `#` and `px`)
- [ ] No new `!important`, IDs or static inline styles
- [ ] Every class used in the markup is defined (audit script: "used but not defined" is empty or explained)
- [ ] No class defined in two places (audit script: "defined in more than one file" is empty)
- [ ] Prettier run, LF line endings
- [ ] Checked the page at desktop width and at under 900px
