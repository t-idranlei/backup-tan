# EricaAI — DESIGN.md

Style system: **Salam UI/UX** (tokens + rules), ported to **vanilla CSS** in `src/index.css` (no Tailwind — the stack stays React + TS + Vite + vanilla CSS). Applied 2026-10-23 as a style-only pass: no data, API or business logic changed.

## Tokens (CSS variables in `src/index.css`)
| Token | Value | Rule |
|---|---|---|
| Brand | `--brand-50…950`, **EquiServe blue** (oklch, hue 266.72); `--brand-700` = `#1C3488` | `--brand-700` on white = 11.1:1. Primary buttons, links, active nav. Dark mode uses `--brand-600` for buttons (white text 7.1:1; `#1C3488` is too close to the dark page). All pairs checked ≥ 4.5:1 text / ≥ 3:1 borders & focus. |
| Neutrals | `--slate-*` | Text slate-900 / muted slate-600; dark: slate-50 / slate-300. Page bg slate-50 (dark slate-900); cards white (dark slate-800). |
| Semantic | `--bg --surface --surface-muted --surface-hover --border --border-input --text --text-muted --link --primary --focus` | Use these in new CSS, never raw hex. |
| Status | `--ok-* --warn-* --bad-*` (100 bg + 800 text; dark 950 + 200) | Always together with a word or icon. |
| Type | body/inputs 16px, line-height 1.5 | One `h1` per page (24px); panel titles `h2`; sections `h3`; table headers 12px uppercase. |
| Radius | inputs/buttons 8px · cards 12px · dialogs 16px · badges pill | |
| Elevation | hairline borders on cards; `--shadow-float` only on floating surfaces (e.g. delete confirmation) | Never border + shadow on a static card. |
| Motion | 150ms colours, 200ms panels; `prefers-reduced-motion` turns transitions off | Never `transition: all`. |
| Layers | header 10 · sidebar 30 · popover 40 | |

## Rules in force
- **Targets ≥ 44×44** (buttons, inputs, tabs, page strip, nav links). Inline text links inside sentences are exempt (WCAG 2.5.8).
- **Visible focus**: `:focus-visible` 2px `--focus` outline everywhere.
- **Labels**: every input/select/textarea has a `<label>` or `aria-label`; icon-only buttons have `aria-label`; page title per page via `usePageTitle()` (`src/hooks/usePageTitle.ts`).
- **Dark mode**: follows the OS (`prefers-color-scheme`). Every colour comes from a variable that has a dark value. The scan image always stays on white paper.
- **Responsive**: ≥1440px three panels (scan · lines · details); 1024–1439px scan + lines side by side, details below; <1024px the sidebar becomes a top bar; <768px one column; <640px the SOA review table becomes cards (`.table-cards` + `data-label`).
- **No inline colours** in TSX — use classes so dark mode works. Dynamic positioning (row boxes on the scan, zoom width) is the only inline style.
- **Overflow wrappers** (`overflow-x: auto`) are `position: relative`.

## Known exemptions / open decisions
- **Tables:** the skill wants every record list as a `DataTable` with search + sort + pagination. Current tables keep their own search (no sort/pagination yet) — that is a feature change, not a style change. `table-rule-exempt: style-only pass (2026-10-23)`.
- **Theme toggle:** not added (dark mode follows the OS). Adding a toggle = new feature.
- **Brand colour:** decided — EquiServe blue `#1C3488` (2026-10-23). Don't use `--brand-500` behind white text (4.44:1).
- **Claim-lines columns:** SUBMISSION shows the same value as TYPE; dropping it (or moving AMOUNT left) would remove the sideways scroll in that panel at laptop widths.
- **Tabs** use buttons with `aria-pressed` (no arrow-key tab pattern yet).
