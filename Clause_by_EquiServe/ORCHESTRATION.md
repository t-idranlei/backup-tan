# Clause — Orchestration

> **Re-orchestrated 2026-11-20.** The stack changed from a Tauri desktop app (Rust + compiled llama.cpp)
> to a **local web app** (Python/FastAPI + React + Ollama). Why: see §10 Decision log.

## 1. Problem
Agents read BASA documents. Many pages. Need to find clauses manually.
One by one. Long handling time (20–55 min per query).

## 2. Solution
Clause — local AI assistant (POC) / AI-powered copilot for Maxicare's LMS.
Reads BASA documents. Answers with exact clause citations.
Handling time: 20–55 min → <1 min.

## 3. Value
- Handling time reduction: 20–55 min → <1 min
- Local by default: runs on the laptop, no data leaves the device (cloud API only if TL-approved)
- Cited: every answer has a clause ID + verbatim quote
- Trustworthy: deterministic citation validator, refusal on out-of-scope

## 4. Stack (decided 2026-11-20)

| Layer | Choice | Why |
|---|---|---|
| Delivery | **Local web app**: runs on the laptop, opens in the browser (`http://localhost:8000`) | Nothing to compile or install as admin. Same shape as the Phase 2 LMS embed (web). |
| UI | React 19 + TypeScript + Vite, built with **Bun** | Partner's area. Built once to static files, served by the backend. |
| Backend | **Python 3.14 + FastAPI** (+ Uvicorn) | Best PDF/table tooling. Eval script is Python too. All packages install as prebuilt wheels. |
| PDF → clauses | **pdfplumber** (MIT) | Good table extraction; BASA docs are mostly benefit tables. PyMuPDF is faster but **AGPL**: only with legal OK. |
| Storage | **SQLite** (Python stdlib) | One local file. FTS5 keyword search built in. |
| Vector search | Embeddings stored in SQLite, cosine similarity with **NumPy** | One BASA = a few thousand clauses → milliseconds. `sqlite-vec`/LanceDB stay Phase 1. |
| AI (switchable) | `LLMProvider` interface → **Ollama** (local, offline) **or** TL-approved cloud API | Ollama is a prebuilt runtime (same engine as llama.cpp), per-user install, no compiling. |
| LLM (POC) | Gemma 4 E2B Instruct Q4_0 (QAT), file already in `models/` | Verified: answers correctly with a valid citation. |
| Embedder (POC) | bge-small-en-v1.5 Q8_0, file already in `models/` | Small, fast, English. |
| Eval | `scripts/eval-basa.py` calls the backend API | Same code path as the demo. |

**Tools needed (all per-user, no admin):** Python 3.14, Bun, Ollama. No C/C++ compiler, no Rust, no Visual Studio.

### Current prototype (as of 2026-11-25)
The table above is the planned app. What runs today is a Streamlit prototype (see §10, 2026-11-20 and 2026-11-25):

| Layer | Prototype |
|---|---|
| UI | Streamlit (`app.py`), `http://localhost:8501` |
| PDF → records | pdfplumber; each benefit-table row → record with plan, section, page (`basa_parser.py`); identical rows across plans merged (1,814 pages → 595 rows) |
| Keyword search | SQLite FTS5 / BM25 (`index/clause.sqlite`) |
| Meaning search | ChromaDB + Ollama `nomic-embed-text` (`index/chroma/`) |
| Retrieval | Both searches merged by reciprocal rank fusion, top 12 (`retrieval.py`) |
| Answer | Claude API `claude-haiku-5-5` (question rewrite + answer), fallback Ollama `gemma-basa` (`answering.py`) |

Not yet in the prototype: clause IDs, deterministic citation validator, counterparty filter, FastAPI/React. The Claude API is the default engine, which differs from "local by default" in §3: TL approval for cloud use with BASA content still needs confirming.

## 5. Phases

### Phase 0: POC (1–1.5 weeks, 2 people)
- Brain: BASA parser + clause schema + citation validator + BASA KB
- Agent: 1 agent ("Clause Assistant")
- Demo: BASA question → cited answer → handling time <1 min
- Eval: 20 gold questions, Recall@5 ≥ 0.8, citation 100%, refusal accurate
- Approval gate: Demo + eval + "fund Phase 1"

**Build order (each step ends with a check):**

| # | Step | Done when |
|---|---|---|
| 0 | Scaffold: `backend/` (FastAPI, venv), `frontend/` (Vite + React via Bun), one run command | `localhost:8000` shows the React page, `/api/health` answers |
| 1 | AI check: register the two `models/` files in Ollama; `LLMProvider` with `ollama` implementation | Gemma answers the MBL test question with a citation; bge returns vectors; timings recorded |
| 2 | Parser: PDF → clauses (id, counterparty, plan, section, title, text, page) | 20 random clauses match the PDF by eye; `pytest` for tricky rows |
| 3 | Index: clauses + embeddings into SQLite | Indexing the sample finishes; re-run skips already-indexed docs |
| 4 | Retriever: top-5, filtered by counterparty (and plan if named) | Right clause in top 5 for ≥ 8 of 10 hand-written questions |
| 5 | Answer + validator + `/api/ask` (streams) | MBL question → Php 170,000 + valid citation; off-topic question → refusal |
| 6 | UI: Chat, AnswerView, CitationCard, RefusalView (DocumentViewer last) | Partner demo flow works end to end in the browser |
| 7 | Eval script | Prints Recall@5, citation validity, refusal accuracy, latency for 20 + 2 questions |
| 8 | Demo prep | Rehearsed demo; metrics slide |

**Status 2026-11-25 (prototype, not the planned FastAPI app):** steps 2–5 exist in Streamlit form: parser (benefit rows with plan, section, page), index (SQLite FTS5 + Chroma), retriever (hybrid, top 12; no counterparty filter yet), answers with `[S#]` + pages (no validator yet). Step 0 scaffold and step 6 React UI not started.

**TL-requested work (2026-11-25):**
1. **Answer quality.** Fuller source details for Claude, cite ≤ 3 pages per source, keep answers to the plans asked about, `check_answers.py` to re-run test questions. In progress.
2. **More documents.** Index every BASA in `docs/basa/`, account picker. Waiting for the PDFs from the TL.
3. **Agents use Clause.** Office-network access, log questions/answers, 👍/👎 feedback, insights page (top questions, 👎 answers, "No value indicated" gaps). Not started.

### Phase 1: Hardening (8–12 weeks, 4 people)
- Improve stack: dinghy-law, LanceDB/sqlite-vec, versioning, ACL, OCR, signed bundles
- Packaging: one-click install for agent laptops (or move to a shared server)
- Team: 2 hires (OCR + admin UI, signed bundles + SSO)
- Deliverable: Legal-grade Clause
- Approval gate: Company-wide rollout approval

### Phase 2: Copilot for LMS (ongoing, 5–7 people)
- Final product: SSO, LMS embed, RBAC agents, audit, telemetry
- Team: 5–7
- Deliverable: Full product

## 6. Roles
| Role | You | Partner | Maxicare |
|---|---|---|---|
| POC | Brain (parser, retrieval, citation) | UI + demo | BASA KB + budget |
| Phase 1 | Architecture + brain + eval gate | UI + QA | Legal review + IT admin + hires |
| Phase 2 | Technical lead | Ops + QA + support | Resources + validation |
| Approval | Plan + ask | Demo support | Stakeholder buy-in |

## 7. Metrics
- Handling time: 20–55 min → <1 min
- Recall@5: ≥ 0.8
- Citation validity: 100%
- Refusal accuracy: out-of-scope → refuse
- Latency (POC, **proposed split**, see note):
  - **< 5 s to the first cited clause** on screen (retrieval only, no LLM)
  - **< 60 s to the full answer** with local Gemma (streamed); < 5 s with the cloud API
- Latency (Phase 1): < 2 s

> **Latency note (measured 2026-11-20, local Gemma 4 E2B on CPU):** model load ~7 s;
> a 1,834-token prompt (5 clauses + 40 filler) took ~127 s to read, then ~3 tokens/s to answer.
> The answer was correct and cited. So a *full LLM answer* in < 5 s is not realistic locally.
> Plan: show the retrieved clause + citation first (fast, deterministic), stream the LLM answer
> after it, keep prompts small (top-3 clauses, trimmed), keep the model loaded, and use the
> cloud API when approved. The split targets above need sign-off.
>
> **Measured 2026-11-25 (Streamlit prototype):** Claude API 2–9 s per answer (question rewrite + answer).
> Local `gemma-basa` ~1.5 min per answer with a ~4k-token prompt, after setting `num_ctx` 8192
> (Ollama's 2,048 default silently cut the sources) and turning off Gemma's thinking (it took ~4 min).

## 8. Approval Ask
### POC:
"Clause proves BASA handling time reduction from 20–55 min to <1 min.
Fund Phase 1 to harden the stack for legal-grade trust:
dinghy-law, LanceDB, versioning, ACL, OCR, signed bundles.
Same brain, hardened skin."

### Phase 1:
"Legal-grade Clause ready for company-wide rollout.
Fund Phase 2 for LMS integration: SSO, embed, RBAC agents, audit, telemetry."

## 9. What Clause is NOT
- Not a mascot. No gecko. No animation. No screen pointing.
- Not a generic chatbot. BASA-focused. Legal. Cited.
- Not cloud-first. Local and offline by default; a cloud API only if TL-approved.
- Not a replacement for legal review. Clause finds and cites. Humans decide.

## 10. Decision log

### 2026-11-20: Tauri + Rust + compiled llama.cpp → local web app (FastAPI + React + Ollama)
**What happened with the old stack** (details: `SETUP-SUMMARY-2026-11-20.txt`, local only):
- Visual Studio Build Tools need admin → had to use the GNU toolchain (WinLibs) instead.
- Then, one after another: spaces in the folder path broke `windres`; a DLL export limit;
  a Windows manifest clash; WinLibs targets Windows 7 (`CreateFile2` missing); CMake silently
  caching old flags; a `llama-cpp-sys-2` bug (ggml libraries not linked on Windows GNU);
  missing `advapi32`; a GCC-on-Windows AVX alignment crash; and antivirus intermittently
  blocking CMake's freshly compiled test programs.
- Every one was fixed and Gemma did answer correctly, but each llama.cpp rebuild took ~10 min
  and the setup was too fragile to hand to a partner or IT.

**Why the new stack:**
- No compiling: Python wheels + Bun + Ollama's prebuilt runtime. Nothing for antivirus to flag at build time.
- No admin rights needed for any tool.
- Web UI now = LMS embed later (Phase 2) with less rework.
- LLM behind an interface: local Ollama for the offline demo, cloud API when approved.

**What was kept:** the plan, metrics, BASA sample, brand files, both downloaded models (`models/`).
**What was removed:** all Tauri/Rust/React scaffold code (recoverable from Git history, commit `beb6c6e`),
the compilers (WinLibs, Rust GNU toolchain, `LIBCLANG_PATH`). Bun and Rust (MSVC) stay installed.

### 2026-11-20: Pivoted from Tauri/Rust stack to Python + Ollama + ChromaDB
Tauri setup on Windows (no admin rights, GNU toolchain) caused excessive friction. Python stack is faster to iterate, easier to debug, and proven working. Production stack will be re-evaluated after POC.

### 2026-11-25: Fixed-size chunks → structured benefit rows + hybrid search
**Problem:** test answers said "No value indicated" although the PDF had the answer (e.g. MBL Platinum - EXECUTIVES = Php 170,000 on p. 142).
- 500-character chunks cut text mid-word and split table rows apart (the "Benefit Type: MBL" row and its "Php 170,000" row were separate chunks).
- Each plan repeats across affiliate codes, so the top 5 results were near-duplicates (26,967 chunks).
- Vector-only search missed exact terms (MBL, EXECUTIVES, St Luke's) and Taglish.

**Decision:** parse each table row into a record with plan, section and page; merge identical rows across plans (595 rows); search with SQLite FTS5 + Chroma vectors merged by rank fusion; Claude rewrites the question into the document's wording first. Streamlit UI kept for the prototype.

**Result:** the 4 test questions answer correctly with Claude in 2–9 s; the TL's mental-health sample returns a cited "Not Covered" for the Silver plans.

**Also found:** Python on this laptop can't write to `%USERPROFILE%` or `%TEMP%` (likely CrowdStrike Falcon), so Streamlit runs headless via `.streamlit/config.toml` and temp files go to `tmp/`.

## 11. Backlog
Ideas go here. Not POC. Phase 1/2. Full list: `BACKLOG.md`.
- Voice (whisper.cpp)
- Screen help (LMS navigation)
- Multi-agent (legal/procurement/subcontractor)
- Mobile app
- Slack/Teams integration
