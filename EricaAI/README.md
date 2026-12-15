# EricaAI MVP

EquiServe Registry of Invoices for Claims Automation — MVP POC.

## Stack
- **frontend** — React + TypeScript + Vite (vanilla CSS)
- **backend** — Express + Node + Prisma + MySQL
- **AI/OCR** — Gemini API
- **Upload method** — Manual upload (frontend drag-drop / file picker)

## Folders
- `backend/` — Express backend + Prisma + MySQL
- `frontend/` — React frontend
- `samples/` — Test-only SOA files (backend testing via curl/Postman)
- `backend/uploads/` — User-uploaded files (gitignored, confidential)

## Setup

### 1. MySQL
```sql
CREATE DATABASE ericaai_db;
