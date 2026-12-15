# Clause / EMILIA AI: session summary (2026-11-26 to 2026-12-03)

Hand this file to a new Claude session to continue. The user writes the project code from
step-by-step instructions, and handles all Git. Claude diagnoses, tests in scratch scripts and
writes the steps, and edits project files only when asked.

## Where things stand (end of 2026-12-03)

- **The index is half-built.** A rebuild was cancelled midway. Don't run Streamlit or
  `check_answers.py` until it has been rebuilt.
- **Next steps:**
  1. Stop Streamlit if it's running. A running Streamlit locks `index/clause.sqlite` and the
     rebuild fails with `PermissionError: [WinError 32]`.
  2. Run `python index_basa.py`. It takes about 73 minutes, almost all of it embedding. Expect
     **4480 groups** in total.
  3. Run `python check_answers.py`. It should pass 6/6.
  4. Run the noise measurement again (same 12 questions; see "Noise" below). The template-label
     slots should fall from 5 to 0.
  5. Commit `basa_parser.py`, `answering.py` and `check_answers.py`. They're uncommitted, and an
     earlier fix was lost once to an undo or discard.
- To keep a long run going after closing the IDE, start it in its own window and keep the laptop
  awake:
  `Start-Process cmd -ArgumentList '/k', 'cd /d "C:\Users\dtabasola\Desktop\Clause_by_EquiServe" && venv\Scripts\activate && python index_basa.py'`

## Project status and plan

- The POC was approved by the boss on 2026-12-02. The Streamlit prototype is the product now; the
  FastAPI/React plan in ORCHESTRATION.md was not started.
- **Order of work:**
  1. Refine responses (current; nearly done).
  2. Aesthetics and UI.
  3. Agent (employee) insights.
- **New name:** EMILIA AI = "EquiServe and Maxicare's Inquiry Lookup & Information Assistant". The
  rename happens in the aesthetics round.
- **Aesthetics plan:**
  - list every "Clause" occurrence and rename it;
  - logo and colours from `docs/brand/Clause_logo.png` through the `.streamlit/config.toml` theme;
    follow `~/.claude/CSS-RULES.md` if CSS is needed;
  - account picker at the top;
  - chat-style input and history;
  - answer first, with the verdict highlighted;
  - cleaner source cards;
  - engine picker under Settings.
- **Agent insights:** log questions and answers to `index/feedback.sqlite`, add 👍/👎, and add an
  insights page.
- **Later:**
  - an IT request for office-network access on port 8501;
  - about 20 questions with correct answers from the TL for a bigger test set (still waiting on
    the TL).

## How the system works

- **Documents:** 8 BASA PDFs in `docs/basa/` (confidential and git-ignored).
  - Accounts: ONE FOOD 2025, JG SUMMIT 2026, JG Summit Retirees 2026, EQUICOM 2026, EQUICOM
    DEPENDENTS 2023, TELEPHILIPPINES (formerly FIS) C81346-01, TELEPHILIPPINES C61411-04 and
    C61411-11.
  - The two C61411 files are near-duplicates; the user keeps both.
  - Converted .md BASAs were rejected because their tables come out scrambled. Use the original
    PDFs.
- **`index_basa.py`:**
  - extracts the pages with pdfplumber and caches them in `index/pages/*.jsonl`;
  - names each account `"{name} {year} ({code})"` from the file name;
  - parses the pages, then builds SQLite FTS5 (`index/clause.sqlite`, with an `account` column)
    and Chroma (nomic-embed-text with `account` metadata).
  - Adding a new BASA means re-running it.
- **`basa_parser.py`:**
  - each table row becomes a Record (plan, section, item, description, limit, page);
  - identical rows from different plans merge into one Group;
  - notes are split at numbered points (`note_points`);
  - free text outside tables goes through `free_text_lines` / `note_blocks`.
- **`retrieval.py`:**
  - hybrid search: BM25 plus vector, combined by reciprocal rank fusion (pool 40, k=12);
  - optional account filter;
  - rows with the same content are merged at search time (`merge_key`, variants per value), and
    the "same row repeats on N more pages" line keeps the context short.
- **`answering.py`:**
  - Claude `claude-haiku-5-5` rewrites the question into the document's wording, then answers;
  - Gemma via Ollama is the fallback.
- **`app.py`:** a sidebar account picker ("All accounts" searches every BASA); each source line
  shows the value summary and the account.
- **`check_answers.py`:** 6 cases (MBL for ONE FOOD, nine major hospitals, tuition refusal, St
  Luke's in Taglish, high-risk exclusions, SILVER mental health). Last result: 6/6.
- **Windows quirk:** Python on this laptop can't write to `%TEMP%`, so scripts point TMP at the
  project's `tmp/`.

## Prompt rules in `answering.py`

- **Answer format:**
  - bold verdict on the first line;
  - short bullets;
  - citations like `[S2, pages 19, 37, 55]`, at most 3 pages;
  - under about 120 words.
- **Answering rules:**
  - only the asked account and plans; loose plan names cover affiliate versions;
  - MBL = Maximum Benefit Limit;
  - partial answers say what is missing;
  - reply in the question's language.
- **Related items:** if the item isn't named, start with **Not mentioned in the BASA**, then give a
  directly related item (device, implant or medicine). A source that only shares a word or a
  general topic, such as a billing heading for a refund question, is not related.
- **Refusal:** no related source, or a non-health question (tuition, salary, leave) → exactly "No
  value indicated in the document."
- **Rewrite rules:**
  - formal medical terms;
  - for procedures, the devices and implants they use;
  - for coverage questions, add exclusions, Not Covered and the formal condition name;
  - keep any company, plan, hospital or benefit the question names.
  - On 2026-12-03 the coverage sentence, which had been pasted three times, was cut to one copy.

## What was fixed in this stretch

1. **Multi-document support:** 8 BASAs with an account picker.
2. **Phaco answer** (the related-item rule): confirmed correct by the TL.
3. **MBL check:** the test's account string didn't match the index.
4. **SILVER check:** the rewrite now always adds exclusions for coverage questions.
5. **Tuition check, failing intermittently:** Claude treated the billing heading as "related".
   Tightened the related rule. Before the change it passed 11 of 11 times in testing, so the
   failure was rare; the rule guards against that one case.
6. **Search-time merge (fix 1):** repeated rows in the top 12 went from 20 to 0–3.
7. **Note cleanup (fix 2):** notes are split into numbered points. Line 130 of
   `basa_parser.py` must be `self.add("", point, "", page)`, not `text`. It once went back to
   `text` after an undo.
8. **Leftover fixes (2026-12-03), in `basa_parser.py`:**
   - **Template filter:** `TEMPLATE_LABEL` drops the blank "SPECIAL INSTRUCTIONS" form labels.
     Every BASA prints them and none fills them in.
   - **Note sections:** a free-text note takes the section open at the top of its page and
     follows the headings printed down the page (`page_headings`, `free_text_lines(page, section)`).
     This moves the vaccine, LOA and PhilHealth notes from Dental to "8. Conditions".
   - **Headings above tables:** `SUB_ITEM` plus `page_headings` fix items like 2.1 whose heading
     is printed above the table (page 4558 in the C61411 files).
   - **Cleanup:** duplicate `EXCLUSIONS` and `table_words` removed, along with the unused
     `free_text_passages`. Claude did this at the user's request and confirmed the result
     matches the tested copy: 4,480 rows.
   - **Left on purpose:** long exclusions #2 and #7. They're real content, and capping or
     splitting them could hide the exclusion that answers a question.

## Noise (same 12 questions × top 12 = 144 slots)

| | Start | After the note fix | Before the last rebuild | Expected next |
|---|---|---|---|---|
| Rows in the index | 4,583 | 4,565 | 4,536 | 4,480 |
| Note slots | 19 | 19 | 16 | to measure |
| Average note length | 695 characters | 353 | 298 | to measure |
| Longest note | 1,224 | 768 | 732 | — |
| Repeated rows | 20 | 3 | 0 | 0 |
| Template-label slots | ~5 | 5 | 5 | 0 |

The 12 questions:
- ONE FOOD: Platinum-EXECUTIVES MBL; vaccines
- EQUICOM 2026: phaco; non-affiliated emergency reimbursement
- JG SUMMIT: dental cleaning
- TELEPHILIPPINES C61411-04: Gold-SUPERVISOR room and board
- EQUICOM DEPENDENTS: maternity for dependents
- TELEPHILIPPINES (formerly FIS): annual check-up (Taglish)
- JG Retirees: physical therapy
- All accounts: SILVER mental health; pre-existing waiting period; nine major hospitals

## Known minor issues (deferred until the bigger test set)

- "full sharing not applicable" wording, and Claude sometimes adds advice nobody asked for.
- Ideas not done:
  - an exclusion cap (about 6 of 12 slots);
  - an error in `search()` for an unknown account name;
  - a phaco case for EQUICOM in `check_answers.py` (must include "intraocular lens", "not covered",
    "Rank and File");
  - updating README/ORCHESTRATION/BACKLOG/HANDOFF, which still describe one BASA.
