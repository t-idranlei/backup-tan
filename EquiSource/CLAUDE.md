# EquiSource

## CSS

Before writing or changing any CSS, or any `className` in the frontend, read
[CSS-RULES.md](CSS-RULES.md) and follow it. Short version:

- Plain CSS, no Tailwind. Styles live in `frontend/src/styles/` and load in this order:
  `tokens.css` → `base.css` → `components.css` → `utilities.css`.
- Search `frontend/src/styles` before adding a class. Every class is defined in one place only.
- New rules go in their numbered section of `components.css`, never at the bottom of the file.
- Use `var(--…)` tokens for colors and spacing. Helper classes like `.mt-4` go only in `utilities.css`.
- After any style change, run `npm run css:audit` in `frontend/`. Fix anything listed under
  "USED BUT NOT DEFINED" or "DEFINED IN MORE THAN ONE FILE".
