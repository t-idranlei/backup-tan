# EMILIA AI (formerly Clause): project summary

**EMILIA AI** = EquiServe and Maxicare's Inquiry Lookup & Information Assistant.
Covers 2026-11-20 to 2026-12-04. The day-by-day record is in `SUMMARIES-BY-DAY.md`.

## What it is

- **Users:** call-centre agents taking calls about Maxicare members' benefits.
- **The problem:** agents look up the member's BASA (benefits schedule) by hand, which takes 20 to
  55 minutes.
- **What EMILIA does:**
  - an agent picks the member's company account and asks in English or Taglish;
  - EMILIA answers in a few seconds, citing the BASA sources and page numbers;
  - when the BASA doesn't say, it gives a fixed refusal: "No value indicated in the document."

## Where it stands (2026-12-04)

| | |
|---|---|
| Status | **POC approved by the boss on 2026-12-02.** The Streamlit prototype is the product being improved. |
| Documents | 8 BASA PDFs across 8 accounts: ONE FOOD, JG Summit, JG Summit Retirees, EQUICOM, EQUICOM Dependents, and three TELEPHILIPPINES files. |
| Index | 4,480 benefit rows. A full rebuild takes about 73 minutes. |
| Answers | Claude API (`claude-haiku-5-5`), 2–9 seconds each. Local Gemma is the offline fallback (about 1.5 minutes each). |
| Test set | `check_answers.py`: **7 of 7 pass** (MBL, nine major hospitals, tuition refusal, St Luke's in Taglish, high-risk exclusions, SILVER mental health, phaco for Rank and File). |
| Current focus | **Data before cosmetics**, at the boss's request: refine functions and answers first. The look is changed only after the boss reviews the app. |

## How it works

1. **Reading the PDFs (`basa_parser.py`, `index_basa.py`):**
   - every row of every benefit table becomes a record with account, plan, section, item, coverage
     and page;
   - rows that repeat across plans are merged;
   - notes are split into numbered points, and blank form labels are dropped.
2. **Searching (`retrieval.py`):**
   - keyword search (SQLite FTS5) and meaning search (Chroma with nomic-embed-text), combined into
     a top 12;
   - limited to the chosen account;
   - repeated rows are merged into one source.
3. **Answering (`answering.py`):**
   - Claude first rewrites the question into the BASA's wording (formal medical terms, related
     devices and implants, exclusions);
   - then it answers from the numbered sources.
   - **Answer rules:**
     - a bold verdict first, then short bullets;
     - citations like `[S2, pages 19, 37, 55]`;
     - under about 120 words;
     - in the question's language.
4. **The app (`app.py`):** EMILIA logo, account picker, question box, answer, and an expandable list
   of sources.

## How it got here

| When | What happened |
|---|---|
| 11-20 | Started as a Tauri desktop app (Rust and a compiled llama.cpp). Without admin rights it needed more than ten build workarounds and about 10 minutes per rebuild. Gemma did answer correctly (139 s). **Dropped the same day for a Python stack.** |
| 11-21 to 11-24 | First Streamlit prototype: 500-character text chunks and local Gemma. |
| 11-25 | Chunks often split a table row, so answers wrongly said "No value indicated". **Switched to one record per table row, combined keyword and meaning search, and Claude answers.** The test questions turned correct. The TL asked for better answers, more BASAs and agent access. |
| 11-26 to 12-01 | 8 BASAs and the account picker; `check_answers.py`; the related-item rule (phaco); fixes for the MBL, SILVER and tuition checks; repeated rows in the results cut from 20 to between 0 and 3; notes made shorter and cleaner. |
| 12-02 | **POC approved.** New name: EMILIA AI. |
| 12-03 | Last parser fixes (blank form labels, note sections, headings printed above tables). |
| 12-04 | Index rebuilt. EMILIA logo files added. Fixes: source values shown correctly, phaco answers reliable, a clear error for an unknown account. Cosmetics paused until the boss's review. |

## Key decisions

- **Python and Streamlit instead of a compiled desktop app:** no admin rights, no compiling, and
  quick to change.
  - The FastAPI/React app in ORCHESTRATION.md wasn't started.
  - Whether to move off Streamlit is open until the boss's review.
- **One record per table row instead of text chunks:** chunks split values from their labels.
- **Claude API first, local Gemma as backup:** Claude is fast and accurate; Gemma works offline but
  takes about 1.5 minutes per answer.
- **Original PDFs only:** BASAs converted to Markdown scramble the tables.
- **Not done on purpose:**
  - merging rows that are numbered differently on different plans (4.4 vs 4.5);
  - cutting the long exclusions, because they're real content.

## Open questions and risks

- **Cloud use isn't approved yet.** The default engine is the Claude API, so questions and BASA rows
  go to Anthropic. The original plan said local by default, and TL or IT approval isn't on record.
- **Citations aren't independently verified.** Sources and pages are real search results, but no
  separate step checks a quoted clause word for word against the PDF.
- **Agent access:** the app runs on one laptop, which has to stay on. Office-network access on port
  8501 needs an IT request.
- **Laptop security software:** Python can't write to `%USERPROFILE%` or `%TEMP%`, probably because
  of CrowdStrike. There are workarounds, but IT may need to make an exception.
- **The test set is small:** 7 cases. The TL's ~20 questions with correct answers haven't arrived.
- **Uncommitted work:** `basa_parser.py`, `app.py`, `answering.py`, `check_answers.py`,
  `retrieval.py` and `assets/`. Fixes have been lost twice before reaching a commit.
- **The docs are out of date:** README, ORCHESTRATION, BACKLOG and HANDOFF still describe one BASA
  and the name "Clause".

## Next steps

1. Commit the open changes.
2. Get the TL's ~20 test questions, then fix the remaining answer-wording issues: "full sharing not
   applicable", and unrequested advice.
3. Boss review of the app.
4. Aesthetics round:
   - rename the remaining "Clause" text;
   - light theme in the logo's blues;
   - chat-style layout;
   - verdict first;
   - cleaner source cards.

   A draft is in `tmp/app_preview.py`.
5. Agent insights: log questions and answers, add 👍/👎, and add an insights page.
6. Before agents use it widely: IT request for network access, and sign-off on using the cloud API.
