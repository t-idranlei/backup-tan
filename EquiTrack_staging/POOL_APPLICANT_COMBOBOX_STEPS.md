# Pool Applicant step 1: a real combobox

> Written Dec 7, 2026. Replaces the "1 · Already on file?" step (search box + `<datalist>` + card list + "Browse All").
> Checked on a copy of the code: `tsc` passes (only the 3 old errors in AppShell/MrfStats/ScheduleInterviewModal remain) and the new component passes `eslint`.

## What you get
- **One control:** a search box with a 🔍 icon, a **×** to clear it and a **▾** button. The dropdown opens **under the box, attached to it**.
- **▾ (or ↓ on an empty box)** shows the **20 newest applicants**. This is what "Browse All" was trying to do; it never worked because `searchApplicants("")` returns `[]` before calling the API.
- **Type 2+ characters** to search by name, mobile (`0917…` or `+63917…`) or email. Matching text is highlighted, up to 10 results.
- Each row shows the name, **APP number**, mobile · email · city, and a **CV tag** (icon + words, so it's not colour alone).
- **Last row is always "Not in the list? Add as new applicant"**, so "Someone else" is one step instead of a button on every card.
- **Keyboard:** ↑/↓ to move, **Enter** to pick (it no longer submits the whole form), **Esc** to close (a second Esc clears), Tab to leave.
- **Loading, error (with "Try again"), no-match and "type 2+ characters" states** are shown in the panel header.
- **No stale results:** every result remembers which query it was for, so slow replies to old keystrokes never show up.
- After picking, the box is replaced by the **picked applicant card** with a **Change** button (or a "New applicant" card with **Search again**).
- Removes the **duplicate search `useEffect`** (there were two, each sending its own request per keystroke) and the leftover Tagalog TODO comments.

## Steps (5 files)
You don't need to rebuild anything. Both containers run dev servers that watch your files (nodemon for the backend, Vite for the frontend), so **saving is enough**. Refresh the page after Step 5.

Tip: in VS Code, **Ctrl+G** jumps to a line number.

---

### Step 1: Backend, so ▾ can list recent applicants
File: `backend/src/controllers/applicantController.js`, inside `async function search` (around line 42).

Replace:
```js
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json({ data: [] });
    }
```
with:
```js
    const q = String(req.query.q || "").trim();

    // No query: the ▾ "browse" list in Pool Applicant shows the newest applicants.
    if (!q) {
      const recent = await Applicant.findAll({
        order: [["created_at", "DESC"]],
        limit: 20,
      });
      return res.json({ data: recent });
    }
    if (q.length < 2) {
      return res.json({ data: [] });
    }
```
Then, a little lower in the same function, change `limit: 5,` to `limit: 10,`.

### Step 2: API helper
File: `frontend/src/api/applicants.ts`. Right **after** the `searchApplicants` function (after its closing `}`, around line 57), add:
```ts

// Most recently added applicants, for the ▾ "browse" list in Pool Applicant step 1.
export async function browseApplicants(): Promise<Applicant[]> {
  const { data } = await api.get<{ data: Applicant[] }>('/api/applicants/search');
  return data.data;
}
```
Keep `searchApplicants` as it is. The dedupe check on submit still uses it.

### Step 3: New component
Create **`frontend/src/components/ApplicantCombobox.tsx`** and paste:
```tsx
import { useEffect, useId, useRef, useState } from "react";
import {
  ChevronDown,
  FileCheck2,
  FileX2,
  LoaderCircle,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { browseApplicants, searchApplicants } from "../api/applicants";
import { type Applicant } from "../types/application";

type Props = {
  /** The applicant picked in step 1, or null. */
  selected: Applicant | null;
  /** True after the recruiter chose "Add as new applicant". */
  isNew: boolean;
  onSelect: (app: Applicant) => void;
  onNewApplicant: () => void;
  /** "Change" on the selected card / the new-applicant note. */
  onClear: () => void;
};

type Status = "idle" | "loading" | "error";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 300;

/** Bolds the parts of `text` that match a word of the query. */
function Highlight({ text, query }: { text: string; query: string }) {
  const words = query
    .trim()
    .split(/\s+/)
    .filter((w) => w.length >= MIN_CHARS)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return <>{text}</>;
  const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
  return (
    <>
      {parts.map((part, i) => (i % 2 === 1 ? <mark key={i}>{part}</mark> : part))}
    </>
  );
}

/**
 * Step 1 of Pool Applicant: search box + dropdown in one control (ARIA combobox).
 * Type 2+ characters to search by name, mobile (09… or +63…) or email,
 * or press ▾ / ↓ on an empty box to browse the most recent applicants.
 */
export function ApplicantCombobox({ selected, isNew, onSelect, onNewApplicant, onClear }: Props) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  // Results remember which query they belong to, so old results never show for a new query.
  const [fetched, setFetched] = useState<{ key: string; data: Applicant[] } | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const [retry, setRetry] = useState(0);

  const trimmed = query.trim();
  const browsing = trimmed.length === 0;
  const tooShort = trimmed.length > 0 && trimmed.length < MIN_CHARS;
  const key = trimmed; // "" means "browse recent"
  const wanted = open && !tooShort;
  const fresh = fetched?.key === key;
  const results = wanted && fresh ? fetched.data : [];
  const status: Status = !wanted ? "idle" : failedKey === key ? "error" : fresh ? "idle" : "loading";

  // Fetch while open: recent applicants for an empty box, search results otherwise.
  // Older requests are ignored, so fast typing never shows stale results.
  useEffect(() => {
    if (!wanted) return;
    let stale = false;
    const timer = setTimeout(
      async () => {
        try {
          const data = key ? await searchApplicants(key) : await browseApplicants();
          if (!stale) {
            setFetched({ key, data });
            setFailedKey(null);
            setActive(data.length ? 0 : -1);
          }
        } catch {
          if (!stale) setFailedKey(key);
        }
      },
      key ? DEBOUNCE_MS : 0,
    );
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [wanted, key, retry]);

  // Close when clicking outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  // Keep the highlighted row in view while using the arrow keys.
  useEffect(() => {
    if (active < 0) return;
    document.getElementById(`${listId}-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  // Results, then one "Add as new applicant" row at the end.
  const optionCount = results.length + 1;
  const newIndex = results.length;

  const choose = (index: number) => {
    if (index < 0 || index >= optionCount) return;
    if (index === newIndex) onNewApplicant();
    else onSelect(results[index]);
    setOpen(false);
    setQuery("");
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) setOpen(true);
        else setActive((i) => (i + 1) % optionCount);
        break;
      case "ArrowUp":
        e.preventDefault();
        if (open) setActive((i) => (i <= 0 ? optionCount - 1 : i - 1));
        break;
      case "Enter":
        // Never submit the whole form from the search box.
        e.preventDefault();
        if (open && active >= 0 && status !== "loading") choose(active);
        break;
      case "Escape":
        if (open) setOpen(false);
        else setQuery("");
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  };

  // ── Picked: show who, with a way back ──
  if (selected) {
    return (
      <div className="combobox-picked">
        <div className="combobox-picked__main">
          <div className="combobox-option__name">
            {selected.first_name} {selected.last_name}
            {selected.applicant_number && (
              <span className="combobox-option__id">APP-{selected.applicant_number}</span>
            )}
          </div>
          <div className="combobox-option__meta">
            {[selected.mobile, selected.email, selected.city].filter(Boolean).join(" · ")}
            {selected.on_file_since && ` · on file since ${selected.on_file_since}`}
          </div>
          <CvTag hasCv={!!selected.cv_file_path} />
        </div>
        <button type="button" className="btn-outline btn-xs" onClick={onClear}>
          Change
        </button>
      </div>
    );
  }

  if (isNew) {
    return (
      <div className="combobox-picked combobox-picked--new">
        <div className="combobox-picked__main">
          <div className="combobox-option__name">
            <UserPlus size={16} aria-hidden /> New applicant
          </div>
          <div className="combobox-option__meta">Fill in their details in step 2.</div>
        </div>
        <button type="button" className="btn-outline btn-xs" onClick={onClear}>
          Search again
        </button>
      </div>
    );
  }

  // ── Search box + dropdown ──
  return (
    <div className="form-group combobox" ref={rootRef}>
      <label className="form-label" htmlFor={`${listId}-input`}>
        Name, mobile or email
      </label>

      <div className="combobox-field">
        <Search size={16} className="combobox-field__icon" aria-hidden />
        <input
          id={`${listId}-input`}
          ref={inputRef}
          type="text"
          className="form-input combobox-field__input"
          placeholder="Search, or press ▾ to browse recent applicants"
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && active >= 0 && active < optionCount ? `${listId}-opt-${active}` : undefined
          }
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        <div className="combobox-field__actions">
          {status === "loading" && open && (
            <LoaderCircle size={16} className="combobox-field__spinner" aria-hidden />
          )}
          {query && (
            <button
              type="button"
              className="combobox-field__btn"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
            >
              <X size={16} />
            </button>
          )}
          <button
            type="button"
            className="combobox-field__btn"
            aria-label={open ? "Close list" : "Browse applicants"}
            tabIndex={-1}
            onClick={() => {
              setOpen((o) => !o);
              inputRef.current?.focus();
            }}
          >
            <ChevronDown size={18} className={open ? "is-flipped" : undefined} />
          </button>
        </div>
      </div>

      {open && (
        <div className="combobox-panel">
          <div className="combobox-panel__head" aria-live="polite">
            {tooShort
              ? `Type at least ${MIN_CHARS} characters`
              : status === "loading"
                ? "Searching…"
                : status === "error"
                  ? "Search failed."
                  : browsing
                    ? "Recent applicants"
                    : results.length
                      ? `${results.length} match${results.length === 1 ? "" : "es"}`
                      : `No applicant matches “${trimmed}”`}
            {status === "error" && (
              <button
                type="button"
                className="combobox-link"
                onClick={() => {
                  setFailedKey(null);
                  setRetry((n) => n + 1);
                }}
              >
                Try again
              </button>
            )}
          </div>

          <ul id={listId} role="listbox" className="combobox-list" aria-label="Applicants">
            {results.map((app, i) => (
              <li
                key={app.id}
                id={`${listId}-opt-${i}`}
                role="option"
                aria-selected={active === i}
                className={`combobox-option${active === i ? " is-active" : ""}`}
                onMouseEnter={() => setActive(i)}
                // mousedown (not click) so the input keeps focus
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(i);
                }}
              >
                <div className="combobox-option__name">
                  <Highlight text={`${app.first_name} ${app.last_name}`} query={trimmed} />
                  {app.applicant_number && (
                    <span className="combobox-option__id">APP-{app.applicant_number}</span>
                  )}
                </div>
                <div className="combobox-option__meta">
                  <Highlight
                    text={[app.mobile, app.email || "no email", app.city || "no city"].join(" · ")}
                    query={trimmed}
                  />
                </div>
                <CvTag hasCv={!!app.cv_file_path} />
              </li>
            ))}

            <li
              id={`${listId}-opt-${newIndex}`}
              role="option"
              aria-selected={active === newIndex}
              className={`combobox-option combobox-option--new${active === newIndex ? " is-active" : ""}`}
              onMouseEnter={() => setActive(newIndex)}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(newIndex);
              }}
            >
              <UserPlus size={16} aria-hidden />
              <span>
                Not in the list? <strong>Add as new applicant</strong>
              </span>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}

function CvTag({ hasCv }: { hasCv: boolean }) {
  return hasCv ? (
    <span className="combobox-cv combobox-cv--ok">
      <FileCheck2 size={13} aria-hidden /> CV on file
    </span>
  ) : (
    <span className="combobox-cv combobox-cv--missing">
      <FileX2 size={13} aria-hidden /> No CV, upload one below
    </span>
  );
}
```

### Step 4: Styles
Paste this at the **end** of `frontend/src/App.css`. It uses the colour tokens already in `styles/tokens.css`.
```css
/* ── Combobox (ApplicantCombobox: Pool Applicant step 1) ──── */
/* Search box with a ▾ button; the dropdown opens under it.
   States: .is-active (highlighted row) | .is-flipped (▾ while open) */
.combobox {
  position: relative;
}

.combobox-field {
  position: relative;
  display: flex;
  align-items: center;
}

.combobox-field__input {
  width: 100%;
  padding-left: 36px;
  padding-right: 100px;
}

.combobox-field__icon {
  position: absolute;
  left: 12px;
  color: var(--gray-400);
  pointer-events: none;
}

.combobox-field__actions {
  position: absolute;
  right: 4px;
  display: flex;
  align-items: center;
  gap: 2px;
}

.combobox-field__spinner {
  margin-right: 4px;
  color: var(--gray-400);
  animation: combobox-spin 0.8s linear infinite;
}

@keyframes combobox-spin {
  to { transform: rotate(360deg); }
}

/* Clear (x) and ▾ buttons inside the right edge of the input */
.combobox-field__btn {
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--gray-500);
  cursor: pointer;
}
.combobox-field__btn:hover {
  background: var(--gray-100);
  color: var(--gray-800);
}

.combobox-field__btn svg {
  transition: transform 0.15s;
}
.combobox-field__btn svg.is-flipped {
  transform: rotate(180deg);
}

.combobox-panel {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 30;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 8px;
  box-shadow: 0 12px 28px rgba(18, 24, 36, 0.14);
  overflow: hidden;
}

.combobox-panel__head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
  background: var(--gray-50);
  border-bottom: 1px solid var(--border);
}

.combobox-link {
  border: none;
  background: none;
  padding: 0;
  font: inherit;
  color: var(--accent);
  text-decoration: underline;
  cursor: pointer;
}

.combobox-list {
  list-style: none;
  margin: 0;
  padding: 4px;
  max-height: 320px;
  overflow-y: auto;
}

.combobox-option {
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
}
.combobox-option.is-active {
  background: var(--blue-50);
  box-shadow: inset 3px 0 0 var(--accent);
}

.combobox-option__name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

.combobox-option__id {
  font-size: 11px;
  font-weight: 500;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

.combobox-option__meta {
  margin-top: 2px;
  font-size: 12px;
  color: var(--gray-500);
}

.combobox-option mark {
  background: none;
  color: var(--accent);
  font-weight: 700;
}

/* "Add as new applicant" row, always last */
.combobox-option--new {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  border-top: 1px solid var(--border);
  border-radius: 0 0 6px 6px;
  font-size: 13px;
  color: var(--accent);
}

/* CV status: icon + words, never colour alone */
.combobox-cv {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
}
.combobox-cv--ok {
  background: var(--tone-green-bg);
  color: var(--tone-green-fg);
}
.combobox-cv--missing {
  background: var(--tone-amber-bg);
  color: var(--tone-amber-fg);
}

/* The picked applicant (or "New applicant") replaces the search box. */
.combobox-picked {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--blue-200);
  border-left: 4px solid var(--accent);
  border-radius: 8px;
  background: var(--blue-50);
}
.combobox-picked--new {
  border-color: var(--border-strong);
  border-left-color: var(--gray-400);
  background: var(--gray-50);
}
.combobox-picked__main {
  min-width: 0;
}
```

### Step 5: `frontend/src/pages/PoolApplicantPage.tsx`
**Work from the bottom up**, so the line numbers above each edit stay correct.

**5a. Replace lines 322–500**, from `{/* ── STEP 1: SEARCH ── */}` down to the blank line just before `{/* ── STEP 2: PERSON DETAILS ── */}`, with:
```tsx
        {/* ── STEP 1: SEARCH ── */}
        <div className="card mb-4">
          <h2 className="card-title-text mb-4">1 · Already on file?</h2>
          <ApplicantCombobox
            selected={isSomeoneElse ? null : selectedApplicant}
            isNew={isSomeoneElse}
            onSelect={(app) => {
              setSelectedApplicant(app);
              setIsSomeoneElse(false);
            }}
            onNewApplicant={() => {
              setSelectedApplicant(null);
              setIsSomeoneElse(true);
            }}
            onClear={() => {
              setSelectedApplicant(null);
              setIsSomeoneElse(false);
            }}
          />
        </div>

```
(Keep the blank line before `{/* ── STEP 2 …`.)

**5b. Delete lines 128–139:** the `handleSelectSamePerson` and `handleSomeoneElse` functions plus the blank line after them. They're no longer used, and TypeScript would flag them.

**5c. Delete lines 103–121:** the **second** `useEffect` that starts with `if (searchQuery.length < 2) {` and ends with `}, [searchQuery]);`, plus the blank line after it. Keep the `listMrfs` effect just above it (lines 99–101).

**5d. Delete lines 61–86:** the `searchError` state (the line with `// 👈 IDAGDAG ITO…`), the first search `useEffect` (ends with `}, [searchQuery]);`) and the blank line after it. Line 87 should then be `// CHANGED: dedupe dialog state`.

**5e. Delete lines 33–35:**
```tsx
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Applicant[]>([]);
  const [isSearching, setIsSearching] = useState(false);
```

**5f. Add the import** under `import { FileDrop } from "../components/FileDrop";` (line 13):
```tsx
import { ApplicantCombobox } from "../components/ApplicantCombobox";
```
Keep the other imports. `Applicant`, `AlertCircle` and `CheckCircle2` are still used further down the page.

### Optional: check that it compiles
```bash
cd /var/www/html/EquiTrack/frontend && npx tsc -p tsconfig.app.json --noEmit
```
You should see only the 3 **old** errors (`AppShell.tsx` Link, `MrfStats.tsx` requestedCount, `ScheduleInterviewModal.tsx` Calendar). Any error mentioning `PoolApplicantPage` or `ApplicantCombobox` means an edit in Step 5 went to the wrong lines.

---

## Test (http://10.11.1.135:5227 → Pool Applicant)
1. Click **▾**: about 20 recent applicants appear under the box, with a "Recent applicants" header.
2. Type a last name: results narrow, and the matching text is blue and bold.
3. Type a **full name** ("Juan Dela Cruz"), a mobile **`0917…`**, the same number as **`+63917…`**, and an email: all should find the person.
4. Use **↓ ↓ Enter**: the applicant card replaces the box, and step 2 says "Using …'s existing record". Pressing Enter must **not** submit the form.
5. Click **Change**: you're back to the search box.
6. Type nonsense ("zzzz"): you see "No applicant matches “zzzz”" plus the **Add as new applicant** row. Pick it, and step 2 shows the empty person form.
7. Click outside the panel, or press **Esc**: it closes.

## Known limits (left alone on purpose)
- **Middle names aren't searched.** The backend matches each word against first name, last name, mobile and email only. Typing "Juan Santos Cruz" with the middle name finds nothing. To include it, add `` { middle_name: { [Op.like]: `%${w}%` } }, `` next to `first_name` in the search `[Op.or]` list.
- **All 92 applicants have no CV**, so for now every row shows the amber "No CV, upload one below" tag. That's correct: picking them still works, and the CV upload in step 3 becomes required, like before.
- The browse list shows the **20 newest** applicants, not everyone. Searching covers everyone.
