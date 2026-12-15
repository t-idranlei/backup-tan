# EMILIA AI (formerly Clause): session summary, 2026-12-04

Hand this file to a new Claude session to continue. It replaces SESSION-SUMMARY-2026-12-03.md.

The user writes the project code from step-by-step instructions and handles all Git. Claude:
- diagnoses problems;
- tests ideas in scratch scripts in `tmp/`;
- writes the steps;
- edits project files only when asked.

## Where things stand (end of 2026-12-04)

- **Index:** rebuilt, with 4,480 groups.
- **Checks:** `check_answers.py` passes **7/7**. The new seventh case is phaco.
- **Uncommitted:** `basa_parser.py`, `app.py`, `answering.py`, `check_answers.py`, `retrieval.py` and the
  new `assets/` folder. Commit them soon: fixes have been lost twice before reaching a commit (see
  "Watch for lost edits").
- **Boss's priority:** functions and refined responses (data) before cosmetics. The boss has to see
  the app before any change to its look. **The aesthetics round is paused.**
- **Next:**
  1. Get the TL's ~20 questions with correct answers. They are still not in, and they are needed
     for the last answer-wording fixes below.
  2. Then fix the wording issues: "full sharing not applicable", and Claude sometimes adding advice
     nobody asked for.
  3. After the boss's review, the aesthetics round (plan below).

## Project status and plan

- The POC was approved by the boss on 2026-12-02. The Streamlit prototype is the product for now.
  The FastAPI/React plan in ORCHESTRATION.md was not started.
  - The user asked whether to stay on Streamlit. Decision: stay until the boss has reviewed it.
- **Order of work:**
  1. Refine responses (current).
  2. Aesthetics and UI (paused).
  3. Agent (employee) insights.
- **Name:** EMILIA AI = "EquiServe and Maxicare's Inquiry Lookup & Information Assistant".
- **Agent insights (later):**
  - log questions and answers to `index/feedback.sqlite`;
  - add 👍/👎;
  - add an insights page.
- **Also later:** an IT request for office-network access on port 8501.

## Done on 2026-12-04

1. **Rebuild and checks:** 4,480 groups and 6/6, followed by the noise measurement below.
2. **Logo files** in `assets/`, cut from the ChatGPT logo sheet:
   - **What was wrong with the sheet:** a grey checkerboard was baked into the JPG, "AI" was pale
     with no outline and touched "EMILIA", and the magnifier lens had checkerboard showing through.
   - **What was fixed:** the checkerboard was keyed out to true transparency; "AI" was recoloured
     blue with a navy outline and moved right; the lens was repainted as glass.
   - **Left out:** the two tagline banners. The small one cuts "Maxicare" off at "Max", and both use
     an invented Maxicare logo.
   - **Files:**
     - `emilia-logo.png`: mascot above the wordmark;
     - `emilia-logo-wide.png`: mascot left, wordmark right;
     - `emilia-mascot.png`: robot only;
     - `emilia-icon.png`: head and shoulders, for the chat avatar later;
     - `emilia-icon-head.png`: head only, for the browser tab.
   - **In use:** `app.py` uses `emilia-logo-wide.png` (width 360) plus the tagline as a caption, and
     `emilia-icon-head.png` as the page icon.
   - The navy outlines almost vanish on a dark background. That's another reason for the light theme.
3. **Source values bug:** `app.py:66` printed `<bound method Hit.value_summary…>`. The fix was
   `h.value_summary()`.
4. **Phaco fix and test:**
   - **Symptom:** "Is phaco covered for Rank and File?" (EQUICOM 2026) refused about half the time.
   - **Cause:** the rewrite sometimes left out "intraocular lens", so the lens row missed the top 12.
   - **Two fixes in `REWRITE_PROMPT`:**
     - The coverage sentence had come back as **three copies**, after being cut to one on 12-03.
       It's one copy again.
     - The device rule now says "**always** add … the devices, implants or medicines it uses, **even
       when the question doesn't mention them**".
   - **Result:** phaco passed 8/8, and the other 6 cases passed twice each (12/12).
   - **The new case:** `EQUICOM = "EQUICOM SERVICES, INC. 2026 (C75986-01)"`; must include
     "intraocular lens", "not covered" and "Rank and File". The question names the plan because
     otherwise Claude only sometimes lists plan names.
5. **Unknown account error:**
   - **Change:** `Retriever.search()` now raises `ValueError` for an account that isn't in the
     index, and suggests close matches using `difflib`. If nothing is close, it lists all 8 accounts.
   - **Why:** it guards scripts like `check_answers.py`. The app's picker can't send a bad name.
6. **Declined:** leaving the item number out of `merge_key` to merge rows numbered differently on
   different plans (4.4 vs 4.5). The user said not to do it, so don't propose it again unless they
   bring it up.

## Watch for lost edits

Two fixes reverted before being committed. After any undo or discard, check that:
- `basa_parser.py` (about line 132) reads `self.add("", point, "", page)`, not `text`;
- `answering.py` `REWRITE_PROMPT` has the coverage sentence **once**, and the device rule says
  "always … even when the question doesn't mention them".

## Noise (12 questions × top 12 = 144 slots), measured 2026-12-04

| | Before the last rebuild | Now |
|---|---|---|
| Rows in the index | 4,536 | 4,480 |
| Template-label slots | 5 | **0** |
| Note slots | 16 | 19 |
| Average note length | 298 characters | 358 |
| Longest note | 732 | 768 |
| Repeated rows (same account, section, item and text) | 0 | 0 |

- **The note numbers aren't strictly comparable.** The old measurement script was lost, and the 12
  questions were reworded from the list.
- **Where the 19 note slots come from:**
  - 10 are the "pre-existing waiting period" question, which is the right content;
  - 3 are pre-existing notes in the maternity question;
  - 1 is real noise: the room-and-board question pulls in the vaccine note.
- Counting the same text under different item numbers as repeats gives 3 (ACU 4.4/4.5 and 4.1/4.3;
  outpatient 1.1/1.2). That's the merge the user declined.

## How the system works

- **Documents:** 8 BASA PDFs in `docs/basa/` (confidential and git-ignored). Use the original PDFs,
  not converted .md files. Accounts as stored in the index:
  - `EQUICOM SERVICES, INC. (DEPENDENTS) 2023 (C76148-03)`
  - `EQUICOM SERVICES, INC. 2026 (C75986-01)`
  - `JG SUMMIT GROUP OF COMPANIES 2026 (C01468-19)`
  - `JG Summit Group Retirees 2026 (C88662-01)`
  - `ONE FOOD GROUP MANAGEMENT SERVICES INC. 2025 (C01350-18)`
  - `TELEPHILIPPINES INC. (formerly FIS GLOBAL SOLUTIONS PHILIPPINES, INC.) 2026 (C81346-01)`
  - `TELEPHILIPPINES INC. 2026 (C61411-11)`
  - `TELEPHILIPPINES INCORPORATED 2026 (C61411-04)`
- **`index_basa.py`:**
  - extracts the pages with pdfplumber and caches them in `index/pages/*.jsonl`;
  - parses them, then builds SQLite FTS5 (`index/clause.sqlite`, with an `account` column) and
    Chroma (nomic-embed-text);
  - takes about 73 minutes;
  - stop Streamlit before running it, or it fails with WinError 32.
- **`basa_parser.py`:**
  - each table row becomes a Record, and identical rows from different plans merge into a Group;
  - notes are split at numbered points;
  - `TEMPLATE_LABEL` drops the blank form labels;
  - free-text notes follow the page headings.
- **`retrieval.py`:**
  - BM25 plus vector search, combined by reciprocal rank fusion (pool 40, k=12);
  - an optional account filter (unknown names raise an error);
  - search-time merge by `merge_key`.
- **`answering.py`:**
  - Claude `claude-haiku-5-5` rewrites the question, then answers;
  - Gemma via Ollama is the fallback.
- **`app.py`:**
  - EMILIA logo header;
  - sidebar with the engine radio, the account picker and the index count;
  - text input and "Ask Clause" button, with sources in an expander.
- **Windows quirk:** Python can't write to `%TEMP%`, so scripts point TMP at the project's `tmp/`.
  Claude's scratch work goes in `tmp/` for the same reason.

## Prompt rules in `answering.py`

- **Answer format:**
  - bold verdict on the first line;
  - short bullets;
  - citations like `[S2, pages 19, 37, 55]`, at most 3 pages;
  - under about 120 words;
  - in the question's language.
- **Related items:** if the item isn't named, start with **Not mentioned in the BASA**, then give a
  directly related device, implant or medicine. A shared word or a general topic doesn't count.
- **Refusal:** no related source, or a non-health question → exactly "No value indicated in the
  document."
- **Rewrite rules:**
  - formal medical terms;
  - for procedures, **always** add the common name and the devices, implants and medicines used;
  - for coverage questions, add exclusions, Not Covered and the formal condition name (stated
    once);
  - keep any company, plan, hospital or benefit the question names.

## Aesthetics round (paused until the boss has reviewed the app)

1. **Step 1 is written but not applied:**
   - **Rename user-facing text in `app.py`:** the button still says "Ask Clause" (line 50), and the
     spinner still says "Loading Clause…" (line 24).
   - **Keep internal names:** `clause.sqlite` and the folder name stay.
   - **Add a `[theme]` to `.streamlit/config.toml`:**
     ```toml
     [theme]
     base = "light"
     primaryColor = "#0A5BC4"
     backgroundColor = "#FFFFFF"
     secondaryBackgroundColor = "#EEF3FC"
     textColor = "#0B1F4B"
     borderColor = "#C9D7F2"
     linkColor = "#0A5BC4"
     baseRadius = "medium"
     ```
     Without it, the app shows Streamlit's dark theme with a red button.
2. **Draft redesign:** `tmp/app_preview.py`, git-ignored, never run or reviewed. It has:
   - `layout="centered"`;
   - the account picker at the top;
   - `st.chat_input` and `st.chat_message` with an EMILIA avatar and history;
   - the verdict as a heading, with a "Not in the BASA" badge;
   - cited sources listed first;
   - example-question buttons on an empty page;
   - settings in a sidebar expander.

   To try it: `streamlit run tmp/app_preview.py --server.port 8502`. It has a preview-only
   `sys.path` line to remove if it is adopted. If CSS is ever needed, follow `~/.claude/CSS-RULES.md`.
3. **Optional:** `client.toolbarMode = "minimal"` in config.toml hides the "Deploy" button.

## Known issues (deferred)

- **Answer wording:** "full sharing not applicable", and unrequested advice. Wait for the TL's
  question set.
- **Ideas not done:** an exclusion cap of about 6 of the 12 slots.
- **Docs are out of date:** README, ORCHESTRATION, BACKLOG and HANDOFF still describe one BASA and the
  name "Clause".

## Scratch files in `tmp/` (git-ignored, safe to delete)

- `phaco_try.py`, `phaco_why.py`, `phaco_ab.py`, `phaco_ab_prompts.py`, `phaco_full.py`: phaco
  diagnosis and testing.
- `acct_try.py`: unknown-account test.
- `logo/`: logo working images.
- `app_preview.py`: the redesign draft.
- The noise script and the logo-cutting scripts were in Claude's temporary folder and may be gone.
