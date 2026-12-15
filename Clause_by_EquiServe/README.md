<div align="center">

# Clause

**Cited answers from your BASA documents.**

[![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![Streamlit](https://img.shields.io/badge/Streamlit-1.67-FF4B4B?logo=streamlit&logoColor=white)](https://streamlit.io/)
[![Ollama](https://img.shields.io/badge/Ollama-local_LLM-000000?logo=ollama&logoColor=white)](https://ollama.com/)
[![SQLite](https://img.shields.io/badge/SQLite-FTS5-003B57?logo=sqlite&logoColor=white)](https://sqlite.org/)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-1.5-FF6446)](https://www.trychroma.com/)
[![License](https://img.shields.io/badge/License-Internal-red)](#license)

*Local AI assistant for Maxicare's LMS. Reads Business Associate Subcontractor Agreement (BASA) documents. Answers with exact clause citations.*

</div>

---

## The Problem

Agents read BASA documents. **Many pages (1,800+).** Need to find specific clauses manually. One by one. Long handling time.

**20–55 minutes per query.** That's the reality.

## The Solution

**Clause** — a local copilot. Ask a question in plain language. Get a cited answer in seconds.

**Handling time: 20–55 min → < 1 min.**

## Features

| Feature | Description | Status |
|---|---|---|
| **BASA Q&A** | Ask in plain language, English or Taglish. Get answers grounded in your BASA documents. | ✅ Prototype |
| **Citations** | Every answer cites its sources (`[S1]`) with page numbers; the sources panel shows each benefit row, its plans and pages. | ✅ Prototype |
| **Clause ID + jump** | Clause ID, verbatim quote, click to jump to the clause in the PDF. | Planned |
| **Refusal** | Unsupported questions → *"No value indicated in the document."* No hallucination. | ✅ Prototype |
| **Local option** | Local Gemma through Ollama runs fully offline. The prototype's default engine is the Claude API (see note below). | ✅ Prototype |
| **Multi-Company** | Filter by account. Answers stay within the correct BASA. | Planned (waiting for more BASA PDFs) |
| **Deterministic Validator** | Non-LLM citation validation. Invalid citation → refusal. | Planned |

> **Cloud note:** the prototype sends the question and the retrieved BASA rows to the Claude API when "Primary: Claude API" is selected in the sidebar (the default). Pick "Fallback: Local Ollama (Gemma)" to keep everything on the machine. Confirm TL approval for cloud use with BASA content.

## What Clause is Not

- ❌ **Not a mascot.** No gecko. No animation. No screen pointing.
- ❌ **Not a generic chatbot.** BASA-focused. Legal. Cited.
- ❌ **Not cloud-first.** Local and offline by default. Privacy-first.
- ❌ **Not a replacement for legal review.** Clause finds and cites. Humans decide.

## Stack

### Prototype (running now)

| Layer | Technology |
|---|---|
| **Delivery** | [Streamlit](https://streamlit.io/) app on the laptop, opens in the browser (`http://localhost:8501`) |
| **PDF parsing** | [pdfplumber](https://github.com/jsvine/pdfplumber) (MIT): benefit tables parsed row by row |
| **Keyword search** | SQLite FTS5 (BM25), Python stdlib |
| **Meaning search** | [ChromaDB](https://www.trychroma.com/) + Ollama `nomic-embed-text` embeddings |
| **LLM** | Claude API (`claude-haiku-5-5`) first; local Ollama `gemma-basa` (Gemma 4 E2B Q4_0) as fallback |

### Planned app

| Layer | Technology |
|---|---|
| **UI** | React 19 + TypeScript + Vite (built with [Bun](https://bun.sh/)) |
| **Backend** | Python 3.14 + [FastAPI](https://fastapi.tiangolo.com/) + Uvicorn |
| **Storage / search** | SQLite (stdlib, FTS5) + embeddings |
| **LLM runtime** | [Ollama](https://ollama.com/) (local) **or** TL-approved cloud API, switchable |

> **Production note:** Local LLM is for POC testing. Production will use the TL-approved API through the same `LLMProvider` interface. Zero API credits burned during POC unless approved.

> **Why not a desktop app?** The first plan was Tauri (Rust + compiled llama.cpp). Without admin rights it needed a fragile compiler setup and long rebuilds. See [`ORCHESTRATION.md` §10](ORCHESTRATION.md#10-decision-log).

## Architecture (prototype)

```
┌──────────────────────────────────────────────────────┐
│  app.py (Streamlit, in the browser)                  │
│  ├─ Question box + engine picker (Claude / Gemma)    │
│  ├─ Sources panel: benefit row, plans, pages         │
│  └─ Answer with [S#] citations                       │
└──────────────────────┬───────────────────────────────┘
                       │
        ┌──────────────▼───────────────────────────┐
        │  answering.py                            │
        │  ├─ Rewrite question into the BASA's     │
        │  │   wording (Claude; handles Taglish)   │
        │  └─ Answer: Claude → fallback Gemma      │
        │  retrieval.py                            │
        │  └─ Keyword + meaning search, merged     │
        │     (reciprocal rank fusion), top 12     │
        └──────────────┬───────────────────────────┘
                       │
        ┌──────────────▼───────────────────────────┐
        │  index/  (built by index_basa.py)        │
        │  ├─ pages.jsonl   page text + tables     │
        │  ├─ clause.sqlite benefit rows + FTS5    │
        │  └─ chroma/       row embeddings         │
        └──────────────────────────────────────────┘
```

**How the index is built** (`index_basa.py` + `basa_parser.py`): the BASA is mostly benefit tables, and each plan repeats across affiliate codes (PB, RMC, OMM, EVG, RCI, ARG, CO). Each table row becomes one record that knows its plan, section and page; identical rows are merged into one entry listing every plan and page it applies to. The ONE FOOD GROUP BASA (1,814 pages) becomes 595 unique benefit rows.

## Getting Started

### Prerequisites

All per-user installs. **No admin rights and no C/C++ compiler needed.**

| Tool | Install | Check |
|---|---|---|
| Python 3.14 | python.org (per-user) | `python --version` |
| Ollama | ollama.com (per-user installer) | `ollama --version` |

- **16 GB RAM** recommended
- **~6 GB free disk space** (models + Ollama copy)
- **Internet for setup** (packages + models) and for the Claude API engine

### Setup

```powershell
# 1. Python environment
python -m venv venv
venv\Scripts\pip install streamlit chromadb ollama anthropic pdfplumber python-dotenv

# 2. Ollama models: embedder + local fallback LLM (GGUF file in models\)
ollama pull nomic-embed-text
ollama create gemma-basa -f models\Modelfile

# 3. Claude API key (optional; without it Clause uses local Gemma)
#    Create .env in the project folder with:  ANTHROPIC_API_KEY=...

# 4. Put the BASA PDF in docs\basa\, then build the index (~10 min first time, ~6 min after)
venv\Scripts\python index_basa.py

# 5. Run, then open http://localhost:8501
venv\Scripts\streamlit run app.py
```

Tested with Streamlit 1.67, ChromaDB 1.5.9, ollama 0.6.3, anthropic 2.13, pdfplumber 0.11.11.

**Notes for this environment:**
- Python here can't write to `%USERPROFILE%` or `%TEMP%` (likely endpoint security). So `.streamlit/config.toml` runs Streamlit headless (skips the first-run email prompt), and the scripts keep temp files in `tmp/`. Open `http://localhost:8501` yourself.
- The first page load after starting takes ~25 s (library imports); a spinner shows meanwhile.
- `index_basa.py` reuses the page cache in `index/pages.jsonl`; add `--fresh` to re-read the PDF. It replaces `index/clause.sqlite` and `index/chroma/` each run.

## Project Structure

```
Clause_by_EquiServe/
├── app.py                 # Streamlit UI
├── answering.py           # Prompts, question rewrite, Claude call, Gemma fallback
├── retrieval.py           # Keyword (FTS5) + meaning (Chroma) search, merged
├── basa_parser.py         # Table rows → benefit records → merged groups
├── index_basa.py          # Builds index/ from the BASA PDF
├── check_answers.py       # Re-runs the test questions (being added)
├── .streamlit/config.toml # Headless mode, no usage stats
├── index/                 # Built index (not in Git: holds BASA text)
├── docs/                  # Brand kit + BASA PDFs (PDFs not in Git)
├── models/                # .gguf files + Ollama Modelfile (models not in Git)
├── extract_test.py        # Early pdfplumber experiment
├── test_rag.py, chroma_db/  # Old prototype (500-char chunks); app no longer uses them
├── BACKLOG.md             # Ideas parking lot
├── ORCHESTRATION.md       # Project plan + stack + decision log
└── README.md
```

## Evaluation

**Now:** `check_answers.py` (being added) re-asks the test questions and checks each answer for required and forbidden text, printing PASS/FAIL:

```powershell
venv\Scripts\python check_answers.py
```

**POC target:** **20 gold questions** from the sample BASA document, plus **2 out-of-scope questions** for refusal testing.

| Metric | Target |
|---|---|
| Recall@5 | ≥ 0.8 |
| Citation validity | 100% |
| Refusal accuracy | 100% (out-of-scope → refuse) |
| Latency (POC) | < 5 s to first cited clause; full local answer streamed (proposed, see ORCHESTRATION §7) |
| Latency (Production) | < 2 s |

Measured 2026-11-25 on the prototype: Claude API answers in 2–9 s; local Gemma in ~1.5 min.

## Roadmap

### POC (Current)
- [x] Stack decided (local web app, FastAPI + React + Ollama)
- [x] Models downloaded and verified (Gemma 4 E2B, bge-small)
- [x] Streamlit prototype (`app.py`)
- [x] BASA table parser (structured benefit rows)
- [x] Index + hybrid retriever (keyword + meaning)
- [ ] Answer quality pass + `check_answers.py` (in progress)
- [ ] Multiple BASA documents + account picker (waiting for PDFs)
- [ ] Agents use Clause: shared access, 👍/👎 feedback, insights page
- [ ] Citation validator
- [ ] Scaffold planned app (FastAPI backend + React frontend)
- [ ] 20 gold question eval
- [ ] Demo: handling time < 1 min

### Phase 1: Hardening
- [ ] `dinghy-law-0.6b` (legal-tuned embedder)
- [ ] LanceDB or `sqlite-vec` (MIT)
- [ ] Clause versioning + `as_of_date`
- [ ] ACL (retrieval-level filtering)
- [ ] OCR fallback + admin correction UI
- [ ] Signed BASA bundle pipeline

### Phase 2: Copilot for LMS
- [ ] SSO integration
- [ ] LMS embed (iframe / LTI)
- [ ] RBAC agents
- [ ] Audit log + telemetry
- [ ] API integration (TL-approved)

See [`ORCHESTRATION.md`](ORCHESTRATION.md) for full plan and [`BACKLOG.md`](BACKLOG.md) for ideas parking lot.

## Contributing

Internal project. Maxicare.

1. Read `ORCHESTRATION.md` for scope
2. Log ideas in `BACKLOG.md`, not in code
3. POC scope is sacred
4. No mascot. Ever.

## License

Internal. Maxicare. All rights reserved.

---

<div align="center">

**Clause** — *Cited answers from your BASA documents.*

Built with 🐍 Python, 📄 Streamlit, and 🏥 healthcare-grade paranoia.

</div>
