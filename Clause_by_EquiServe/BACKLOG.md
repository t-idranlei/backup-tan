# Clause — Backlog

Ideas go here. Not POC. Phase 1/2.

---

## Phase 1 (Hardening, 8–12 weeks)

### Retrieval & Embedding
- [ ] Swap `bge-small` → `dinghy-law-0.6b` (legal-tuned embedder)
- [ ] Migrate `sqlite-vector` → `sqlite-vec` (MIT) or LanceDB (scale)
- [ ] Add legal reranker (cross-encoder) if Recall@5 plateaus
- [x] Hybrid search (BM25 + vector) for better clause recall — in the prototype since 2026-11-25 (SQLite FTS5 + Chroma, rank fusion)
- [ ] Query expansion for legal synonyms (e.g., "indemnify" ↔ "hold harmless") — partly: Claude rewrites questions into the BASA's wording, plus a small Taglish word map in `retrieval.py`; no legal synonym list yet
- [ ] Plan-aware ranking: boost rows for the plan named in the question, if tests show plans getting mixed up

### Parsing & Documents
- [ ] OCR fallback for scanned BASA PDFs (tesseract)
- [ ] Admin correction UI for low-confidence parsed clauses
- [ ] Support DOCX, PPTX, TXT (not just PDF)
- [x] Table extraction for BASA schedules/annexes — prototype parses benefit-table rows (`basa_parser.py`)
- [ ] Small tables nested inside a row (e.g. the reimbursement grid under exclusion 1) come out with split words ("Hospit al"); kept attached to their row for now
- [ ] Cross-reference resolution ("subject to Section 12.3")

### Versioning & Audit
- [ ] Immutable clause versions + `superseded_by` pointer
- [ ] `as_of_date` query param (time-travel)
- [ ] Amendment diff viewer (old vs new clause)
- [ ] Local audit log (query, retrieved clauses, answer, citation)
- [ ] Opt-in encrypted audit sync to compliance endpoint

### Access Control
- [ ] ACL manifest (signed, per-role, per-agreement)
- [ ] Retrieval-level filtering (not prompt-level)
- [ ] RBAC agents (legal/procurement/subcontractor/lms-admin)
- [ ] Subcontractor isolation test (A cannot retrieve B's clause)

### Deployment & Ops
- [ ] Signed BASA bundle pipeline (IT-managed)
- [ ] Auto-update with signature verification
- [ ] SSO integration (Maxicare identity provider)
- [ ] Telemetry (opt-in, redacted: latency, refusal rate, citation validity)
- [ ] Signed installer (Windows MSI, macOS DMG, Linux AppImage)

### UI/UX
- [ ] Citation jump (click citation → highlight clause in document viewer)
- [ ] Streaming answers (<2s perceived latency)
- [ ] Answer history / session persistence
- [ ] Export answer + citation as PDF
- [ ] Dark mode (professional, not playful)

---

## Phase 2 (Copilot for LMS, ongoing)

### LMS Integration
- [ ] LMS embed (iframe / LTI plugin)
- [ ] Pass `course_id` / `program_id` as metadata filter
- [ ] LMS session token for SSO
- [ ] Per-course BASA knowledge bases
- [ ] Instructor dashboard (usage, top queries, refusal rate)

### Agents & Personalization
- [ ] Multi-agent: legal, procurement, subcontractor, LMS admin
- [ ] Agent templates (instructions, answer length, voice, KB)
- [ ] User preferences (answer style, citation format)
- [ ] Saved queries / favorites

### Voice & Accessibility
- [ ] Voice query (whisper.cpp, local)
- [ ] Spoken answers (local TTS)
- [ ] Screen reader compatibility
- [ ] Keyboard shortcuts (global hotkey)

### Analytics & Reporting
- [ ] Handling time dashboard (before/after)
- [ ] Top unanswered questions (gaps in BASA KB) — pulled forward by the TL (2026-11-25), see ORCHESTRATION §5 item 3
- [ ] Citation validity trends
- [ ] User satisfaction (thumbs up/down) — pulled forward by the TL (2026-11-25), see ORCHESTRATION §5 item 3

### Platform
- [ ] Mobile app (iOS/Android, local model)
- [ ] Slack/Teams integration
- [ ] Browser extension
- [ ] API for third-party integration (local only)

---

## Ideas Parking Lot (Unsorted)

- [ ] Mascot (NO — kay GetcKo lang 'yon)
- [ ] Screen help (LMS navigation — separate problem, Phase 2+)
- [ ] Vision (screen reading — not BASA problem)
- [ ] Gamification (badges, streaks — not legal tool)
- [ ] Social features (sharing answers — privacy risk)
- [ ] Cloud sync (NO — offline-first)
- [ ] Fine-tuned LLM on BASA (Phase 2+, if needed)
- [ ] Multi-language support (Filipino, English — Phase 2+)
- [ ] Contract comparison (BASA vs BASA — Phase 2+)
- [ ] Risk flagging (auto-detect unusual clauses — Phase 2+)

---

## Dev Environment & Stack (Tech Debt)

The stack changed on 2026-11-20 from Tauri + Rust + compiled llama.cpp to a local web app
(FastAPI + React + Ollama). See `ORCHESTRATION.md` §10. The old Rust/GNU workarounds are gone.
These are follow-ups for the new stack, not POC blockers.

- [ ] **Latency sign-off.** Local Gemma reads ~14 tokens/s of prompt on CPU, so the POC target is proposed as "< 5 s to first cited clause, full answer streamed". Get stakeholder OK, or approve the cloud API for the demo.
- [ ] **GPU acceleration via Ollama** (Vulkan/iGPU) if local answers are too slow. No SDK or admin needed for Ollama's prebuilt runtime; test on the target laptops.
- [ ] **Cloud `LLMProvider`** once a TL-approved API exists (same interface as Ollama).
- [ ] **PDF library licence.** POC uses pdfplumber (MIT). PyMuPDF is faster/better at tables but AGPL; only switch with legal OK.
- [ ] **Packaging for agent laptops** (Phase 1): one-click install (Python + Ollama + models), or move Clause to a shared internal server.
- [ ] **Desktop shell (optional).** If a desktop app is still wanted later, wrap the same web UI (e.g. Tauri as a thin shell calling the local API, no llama.cpp compile).
- [ ] **Python write block.** Python can't write to `%USERPROFILE%` or `%TEMP%` on this laptop (PowerShell can; likely CrowdStrike Falcon). Workarounds in place: headless Streamlit, temp files in `tmp/`. Ask IT for an exception if other tools hit "Access is denied".
- [ ] **Cloud default.** The prototype's default engine is the Claude API; README/ORCHESTRATION say local by default. Confirm TL approval or switch the default to local Gemma.
- [ ] **Refusal wording.** Prototype says "No value indicated in the document."; earlier docs used "Hindi ito nakasaad sa BASA documents." Pick one.
- [ ] **Embedder choice.** Prototype uses Ollama `nomic-embed-text`; the plan names `bge-small-en-v1.5` (file in `models/`). Decide which to keep.
- [ ] **`requirements.txt`.** Dependencies are only listed in README setup; pin them in a file.
- [ ] **Old prototype cleanup.** `chroma_db/`, `test_rag.py`, `extract_test.py` are no longer used by the app.
- [ ] **Proper square logo mark.** `docs/brand/Clause_logo.png` is detailed and hard to read at favicon size; make a simple square mark (e.g. the "C" magnifier).

---

## Rules

1. **POC scope is sacred.** No backlog item goes into POC.
2. **Log ideas here, not in code.** Don't explore during POC.
3. **Review weekly.** Move items to Phase 1/2 as needed.
4. **Kill ruthlessly.** If it doesn't serve BASA handling time, drop it.
5. **No mascot.** Ever. Kay GetcKo lang 'yon.