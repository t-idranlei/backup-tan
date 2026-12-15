# EquiSource

**Manpower Requisition Form (MRF) and Job Description (JD) management**
Part of the **EquiSuite ERP** ecosystem · Onboarding track

---

## About

EquiSource is where a hiring need starts. Departments write and approve job descriptions, then raise Manpower Requisition Forms against them. Each MRF goes through a fixed approval chain. Once approved, it is handed to **EquiTrack** (the Applicant Tracking System) for sourcing, interviews and endorsement.

Built for the **Recruitment department** of EquiServe. It handles:

- Job descriptions: create, approve, and print on HR's controlled form SF-HRD-07-06
- MRFs: create, save as draft, submit, approve, return, resubmit and reject
- Approval chains by request type, with a self-approval rule
- Headcount per site, employment and hiring type, and reason attachments

**Why it exists:** see the [Project Brief](docs/PROJECT.md) for the problems EquiSource and EquiTrack solve (draft, pending confirmation by Recruitment and HR).

---

## Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19 + TypeScript 6 + Vite 8, React Router 7 |
| **Styling** | Plain CSS with design tokens, see [CSS-RULES.md](CSS-RULES.md) |
| **Backend** | Node.js ≥ 20 + Express 5 (plain JS) |
| **ORM** | Sequelize 6 |
| **Database** | MySQL 8.0 in Docker, plus Adminer |
| **Auth** | JWT + bcrypt, with `token_version` for real logout |

---

## Project structure

```
EquiSource/
├── backend/            # Express API (models, migrations, seeders, services, controllers, routes)
├── frontend/           # React SPA
├── docker/             # backup script, MySQL init folder
├── docs/
│   └── PROJECT.md      # project brief: problems solved, EquiTrack integration
├── docker-compose.yml  # MySQL 8.0 + Adminer
├── CSS-RULES.md        # house CSS rules
└── AUDIT-*.md          # code audits (Oct 29 and Oct 30, 2026)
```

`backend/` and `frontend/` each have their own `node_modules`. Run `npm install` in each.

---

## Getting started

Only the database runs in Docker. The backend and frontend run on the host.

1. Create the root `.env` (`MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`), `backend/.env` and `frontend/.env`.
2. Start the database:
   ```
   docker compose up -d
   ```
3. Start the backend:
   ```
   cd backend
   npm install
   npm run dev
   ```
4. Start the frontend in a second terminal:
   ```
   cd frontend
   npm install
   npm run dev
   ```

First-time database setup (importing the baseline dump, fixing the migrations table name) is in `HANDOFF.md`, section 4. `HANDOFF.md` is kept on the developer's machine and is not in git.

---

## Ports

| Service | URL |
|---|---|
| **Frontend** | http://localhost:5192 |
| **Backend API** | http://localhost:7500 |
| **Health check** | http://localhost:7500/api/health |
| **MySQL** | `127.0.0.1:3307` |
| **Adminer** | http://localhost:8080 |

`frontend/.env` sets `VITE_API_URL=http://localhost:7500`, without `/api`.

---

## Roles

Roles come from the user's position.

| Position | Roles |
|---|---|
| Assistant Manager (L3) | Requestor |
| Manager, Senior Manager (L4) | Requestor, Approver |
| Recruitment Head (L4) | Requestor, Approver, Viewer, SuperAdmin |
| SysAd | SysAdmin |

---

## MRF approval chains

| Request type | Steps (in order) |
|---|---|
| New Position | Dept Manager → Sales → HR Head → Finance Head → Recruitment |
| Additional | Dept Manager → Sales → HR Head → Finance Head → Recruitment |
| Replacement | Dept Manager → HR Head → Recruitment |

- At each step the approver can **approve**, **return** (the requestor edits and resubmits; a new cycle starts and earlier decisions are kept) or **reject**.
- A requestor may approve their own step only if nobody ranks higher in their department.
- An MRF can only be raised on an Active, Approved JD.

---

## Integration

**EquiTrack** (Applicant Tracking System) is downstream. It keeps a hard foreign key to `equisource.mrfs` and reads each approved MRF. Writing progress back to EquiSource (passed-final count, released seats) is planned. Details and open gaps are in the [Project Brief](docs/PROJECT.md#2-integration-with-equitrack).

---

## Documentation

| Document | What's in it |
|---|---|
| [docs/PROJECT.md](docs/PROJECT.md) | Problems solved, EquiTrack integration, open questions |
| [CSS-RULES.md](CSS-RULES.md) | Rules for any CSS or `className` change |
| [AUDIT-2026-10-29.md](AUDIT-2026-10-29.md) | Audit 1: 60 issues |
| [AUDIT-2026-10-30.md](AUDIT-2026-10-30.md) | Audit 2: re-check, new issues, browser test plan |
| [QA-ADDRESS-REPORT.md](QA-ADDRESS-REPORT.md) | Dev team's response to Audit 1 (historical) |
| `HANDOFF.md` | Full developer handoff (local only, not in git) |

---

## License

**Private.** Internal EquiSuite ERP module. Not for public distribution.
