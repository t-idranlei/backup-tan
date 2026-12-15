# EMILIA AI (formerly Clause): summaries by day, 2026-11-20 to 2026-12-04

Compiled on 2026-12-04 from these sources:
- `SETUP-SUMMARY-2026-11-20.txt`;
- `HANDOFF.md` (as of 2026-11-25);
- the decision log in `ORCHESTRATION.md`;
- `BACKLOG.md`;
- `SESSION-SUMMARY-2026-12-03.md` and `SESSION-SUMMARY-2026-12-04.md`;
- the Git log and the dates of the Claude sessions.

**Gap:** the 12-03 summary covers 2026-11-26 to 2026-12-03 as one stretch. The work in that stretch
is listed in the order it happened, but the exact day of each item isn't recorded in any of these
files.

---

## 2026-11-20 (Friday): setup, the Tauri attempt, and the stack change

- **Plan at the start:** Clause as a Tauri 2 desktop app with a Rust core (llama.cpp, SQLite) and a
  React/TypeScript UI with Bun. The project folder was a skeleton of empty files.
- **No admin rights on the laptop:** Visual Studio Build Tools failed (UAC can't be approved).
  Switched to a no-admin toolchain: WinLibs (GCC, Clang, CMake, Ninja) and Rust's GNU toolchain,
  pinned to the project.
- **First app run worked after five fixes:**
  - a missing app icon;
  - spaces in the folder name breaking `windres`;
  - a linker export limit (crate-type changed to `rlib`);
  - a Windows manifest clash;
  - port 1420 already in use.
- **Model downloader fixed:**
  - the wrong Gemma repository was replaced with Google's QAT Q4_0 build;
  - real SHA-256 checksums were added;
  - downloads now resume and stream;
  - both models later downloaded and verified (Gemma 4 E2B 3.35 GB, bge-small 36.8 MB).
- **Gemma smoke test through llama.cpp:**
  - It needed six more workarounds:
    - the Windows 7 target;
    - CMake caching old settings;
    - a crate bug that left the ggml libraries unlinked;
    - a missing `advapi32`;
    - an AVX alignment crash;
    - antivirus locking CMake's test programs.
  - The answer was correct and cited: MBL Platinum - EXECUTIVES = Php 170,000. It took 139 s on the
    CPU.
- **Decision: drop Tauri, Rust and llama.cpp.** Each rebuild took about 10 minutes and the setup was
  too fragile to hand over.
  - New plan: a local web app with Python and FastAPI, React and Vite, and Ollama, with an optional
    TL-approved cloud API.
  - The scaffold code and the compilers were removed. It can be recovered from commit `beb6c6e`.
- **Docs:** README, ORCHESTRATION, BACKLOG, HANDOFF and `.gitignore` were updated.
- **Commits:**
  - `beb6c6e` "Tulak ng bibig, kabig ng dibdib";
  - `6f2a671` "Edited README".

## 2026-11-21 to 2026-11-24: first Streamlit prototype

- A Python prototype was built in Streamlit instead of FastAPI and React, so answers could be tested
  sooner.
- The first version cut the BASA into 500-character chunks in Chroma (the `chroma_db/` folder) and
  answered with local Gemma through Ollama.
- The exact days aren't recorded. The 11-25 entries below describe its problems and the rebuild.

## 2026-11-25 (Wednesday): structured rows, hybrid search, Claude answers

- **Problem:** answers said "No value indicated" when the PDF did have the answer.
  - The 500-character chunks split table rows; the MBL label and its amount ended up in different
    chunks.
  - The index had 26,967 chunks, so the top 5 results were near-duplicates.
  - Vector-only search missed exact terms like MBL, EXECUTIVES, St Luke's and Taglish words.
- **Fix:**
  - `basa_parser.py` turns each table row into a record with plan, section and page, and merges
    identical rows across plans. 1,814 pages became 595 rows.
  - Search is SQLite FTS5 plus Chroma, combined by rank fusion (top 12).
  - Claude (`claude-haiku-5-5`) rewrites the question into the document's wording, then answers
    with `[S#]` and page citations.
  - Local Gemma is the fallback (`num_ctx` 8192, thinking off).
- **Result:** correct answers in 2–9 s on:
  - MBL;
  - nine major hospitals;
  - tuition (correctly refused);
  - St Luke's in Taglish;
  - high-risk exclusions;
  - the TL's mental-health question for SILVER.
- **Found:** Python on this laptop can't write to `%USERPROFILE%` or `%TEMP%` (probably CrowdStrike).
  - Streamlit now runs headless.
  - Temp files go to the project's `tmp/`.
- **The TL asked for three things:**
  1. Better answers: a `check_answers.py`, at most 3 pages per citation, and values only for the
     plans asked about.
  2. More BASA documents, with an account picker.
  3. Agents using it: network access, logging, 👍/👎, and an insights page.
- `HANDOFF.md` was rewritten (as of 2026-11-25).

## 2026-11-26 to 2026-12-01: more documents and answer quality

The exact days aren't recorded. A side chat on 11-26 was already discussing the account picker, so
the multi-document work started around 11-26. In order:

1. **Multi-document support:**
   - 8 BASA PDFs;
   - each account named `"{name} {year} ({code})"`;
   - an `account` column in SQLite and account metadata in Chroma;
   - an account picker in the sidebar, with "All accounts".
2. **`check_answers.py`:** 6 cases (MBL, nine hospitals, tuition refusal, St Luke's Taglish, high-risk
   exclusions, SILVER mental health).
3. **Phaco answer, the related-item rule:** if an item isn't named, the answer starts with "Not
   mentioned in the BASA" and gives a directly related device, implant or medicine. The TL confirmed
   it was correct.
4. **MBL check:** it was failing because the test's account string didn't match the index.
5. **SILVER check:** the rewrite now always adds exclusions to coverage questions.
6. **Tuition check, failing now and then:** Claude treated a billing heading as "related". The
   related rule was tightened.
7. **Search-time merge:** repeated rows in the top 12 dropped from 20 to between 0 and 3.
8. **Note cleanup:** notes are split into numbered points. Average note length fell from 695 to 353
   characters.

## 2026-12-02 (Wednesday): POC approved, new name

- **The boss approved the POC.** The Streamlit prototype became the product to improve. The
  FastAPI/React plan wasn't started.
- **Order of work agreed:**
  1. refine responses;
  2. aesthetics and UI;
  3. agent insights.
- **New name:** EMILIA AI = "EquiServe and Maxicare's Inquiry Lookup & Information Assistant". The
  rename was set for the aesthetics round.
- **Commit:** `dc01a83` "terflor".

## 2026-12-03 (Thursday): leftover parser fixes, rebuild cancelled

- **Fixes in `basa_parser.py`:**
  - `TEMPLATE_LABEL` drops the blank "SPECIAL INSTRUCTIONS" form labels that every BASA prints;
  - free-text notes take the section printed above them on the page, which moved the vaccine, LOA
    and PhilHealth notes from Dental to "8. Conditions";
  - items whose heading is printed above the table, like 2.1, are now parsed;
  - duplicate and unused code was removed.
- **Kept on purpose:** the long exclusions #2 and #7. They're real content.
- **Rewrite prompt:** the coverage sentence, pasted three times, was cut to one copy. That edit was
  later lost before a commit; see 12-04.
- **Index:** a rebuild was cancelled midway, which left the index half-built.
- `SESSION-SUMMARY-2026-12-03.md` was written.

## 2026-12-04 (Friday): rebuild, logo, data fixes

- **Index rebuilt:** 4,480 groups. `check_answers.py` passed 6/6.
- **Noise re-measured:** template-label slots fell from 5 to 0, repeated rows stayed at 0, and there
  were 19 note slots. Only one of the 19 was real noise.
- **Aesthetics started:**
  - a rename and theme step was written;
  - the logo still said "Clause", so the user made an EMILIA AI logo with ChatGPT;
  - Claude cleaned it up and cut it into 5 files in `assets/` (checkerboard removed, "AI"
    recoloured and outlined, the magnifier lens repainted);
  - `app.py` now shows the wide logo and the head icon.
- **Aesthetics paused:** the boss wants functions and refined responses before cosmetics, and must
  see the app first. A redesign draft sits unused in `tmp/app_preview.py`.
- **Data fixes:**
  - **Source values:** `app.py:66` showed `<bound method …>`. The fix was `h.value_summary()`.
  - **Phaco:** it refused about half the time because the rewrite dropped "intraocular lens". The
    triple coverage sentence was back; it was cut to one again, and the device rule now says
    "always". Phaco passed 8/8, and the check passes 7/7 with the new phaco case.
  - **Unknown account name:** `search()` now raises a clear error with close matches.
- **Declined:** merging rows numbered differently on different plans (4.4 vs 4.5).
- **Written:** `SESSION-SUMMARY-2026-12-04.md`, and this file.
- **Still open:**
  - commit the changed files (`basa_parser.py`, `app.py`, `answering.py`, `check_answers.py`,
    `retrieval.py`, `assets/`);
  - the TL's ~20 test questions;
  - the answer-wording fixes;
  - the aesthetics round after the boss's review.
