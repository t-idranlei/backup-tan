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