================================================================================
ERICA AI - PROJECT HANDOFF DOCUMENT
EquiServe Registry of Invoices for Claims Automation
================================================================================

DATE: Tuesday, October 20, 2026
STATUS: Phase 3 (Development) - Backend & Core UI Complete, Refinements Needed
NEXT STEP: Update lineType extraction, Auto-match LOE to lines.

--------------------------------------------------------------------------------
1. TECH STACK & ENVIRONMENT
--------------------------------------------------------------------------------
Frontend: React + TypeScript + Vite + Vanilla CSS
Backend:  Express + Node.js (ERN)
Database: MySQL (native install) + Prisma ORM
AI/OCR:   Vertex AI (Gemini 3.5 Flash) - Primary | Gemini API (Fallback)
Ports:    Backend = 7900 | Frontend = 5207
Env File: backend/.env (Required variables below)
  - DATABASE_URL="mysql://root:@localhost:3306/ericaai_db"
  - GEMINI_API_KEY="AIzaSy..."
  - VERTEX_MODEL="gemini-3.5-flash"
  - VERTEX_ENDPOINT="https://aiplatform.googleapis.com/v1/publishers/google/models"
  - PORT=7900

--------------------------------------------------------------------------------
2. DATABASE SCHEMA (Prisma)
--------------------------------------------------------------------------------
* Soa: Header info (soaNumber, provider, payorHmo, totals, status).
* Batch: File uploads (fileName, filePath, fileHash, pages, status, soaId).
* InvoiceLine: Extracted rows (lineNo, patientName, hospBill, pfBill, amountDue, bbox, lineType, remarks).
* LineDocument: Supporting docs (docType: LOE/CHARGE_SLIP, fileName, status: PENDING/MATCHED/FLAGGED).
* ClaimEntry: MediLink form data (Phase 2 proper).

--------------------------------------------------------------------------------
3. BACKEND ARCHITECTURE & AI PIPELINE
--------------------------------------------------------------------------------
* Upload Pipeline:
  - Multer receives 1-20 files (PDF/TIF/JPG/PNG) -> Saved to `uploads/batch-<id>/original.tif`
  - `document.service.js`: Rasterizes TIF/PDF into `page-1.jpg, page-2.jpg...` (max 2000px wide).
* OCR Pipeline (`ocr.service.js`):
  - Step 1 (Classify): Sends ALL pages to Gemini to classify as SOA, LOE, CHARGE_SLIP, RECEIPT, or OTHER. Also extracts SOA Header (Total, Provider).
  - Step 2 (Extract Lines): Sends only SOA pages to Gemini to extract patient rows, amounts, and bounding boxes (box_2d).
  - Step 3 (Self-Check): If extracted lines total != SOA Header Total, it retries once with a correction hint.
* Phase 2 - Document Validation (`document.controller.js`):
  - Upload LOE -> OCR extracts LOE Number, Patient Name, Amount.
  - Validates against InvoiceLine. If Name and Amount match (with 1 peso tolerance) -> Status = "MATCHED", else "FLAGGED".
* Phase 2 - Remarks (`line.controller.js`):
  - PATCH endpoint to save manual text notes per claim line.

--------------------------------------------------------------------------------
4. FRONTEND ARCHITECTURE (React)
--------------------------------------------------------------------------------
* Pages: ScanBatches (Upload) | SoaReview (Dashboard) | SoaDetail (3-Panel View)
* SoaDetail.tsx (The core UI):
  - Left Panel: DocumentViewer (Shows scan, highlights row bounding box, page pagination).
  - Middle Panel: Claim Lines Table (Searchable, shows status, amount).
  - Right Panel: TABS (Claim line | Batch reg | SOA checks | Documents).
    - Claim Line Tab: Breakdown (HB/PF/Amount) + Remarks textbox.
    - Documents Tab: Upload buttons for LOE and Charge Slip, shows AI validation status.
* CSS: `index.css` contains all styles (sidebar, tables, panels, tabs, viewer).

--------------------------------------------------------------------------------
5. WHAT IS WORKING RIGHT NOW
--------------------------------------------------------------------------------
[x] Multi-page TIF/PDF Ingestion (12+ pages tested successfully).
[x] AI Page Classification (Separates SOA tables from LOE/CS/Receipts).
[x] AI Line Extraction (Patient name, amount, bounding boxes).
[x] 3-Panel UI (Document Viewer, Table, Tabs).
[x] Upload LOE -> AI extracts data -> Validates Match/Flag against claim line.
[x] Add and Save Remarks per claim line.
[x] Export to Excel, CSV, JSON.

--------------------------------------------------------------------------------
6. KNOWN ISSUES & NEXT STEPS (For next session)
--------------------------------------------------------------------------------
[ ] ISSUE: The `lineType` (e.g., IP HB, OP HB, OP PF) is currently returning "SOA_LINE" or null.
    FIX: Update `LINES_PROMPT` in `ocr.service.js` to explicitly ask AI to look for Inpatient/Outpatient and Hospital Bill/Professional Fee headers and columns.

[ ] FEATURE: Auto-match Supporting Documents.
    Currently, user must manually upload LOE/CS per claim line.
    FIX: If the 12-page TIF contains LOE/CS pages, extract the Patient Name from those pages and automatically link them to the matching InvoiceLine.

[ ] VERIFY: TL's UI reference (screenshot from Oct 20).
    UI matches the structure (Tabs, 3-panels), but the internal data (Itemized charges, MediLink form) are placeholders. Needs API integration if MediLink is required later.

[ ] GIT: Ensure `.gitignore` is working. Run `git add .` and `git commit -m "Phase 2 UI & Document Upload complete"`.

--------------------------------------------------------------------------------
7. GIT / VERSION CONTROL REMINDERS
--------------------------------------------------------------------------------
* NEVER commit `uploads/` folder (contains client confidential scans).
* NEVER commit `.env` or `dev-gemini.json` (contains API keys).
* Ensure `samples/` folder is ignored.

================================================================================
END OF HANDOFF
================================================================================