<div align="center">

# 🎯 EquiTrack

**Applicant Tracking System (ATS)**  
Part of the **EquiSuite ERP** ecosystem · Onboarding Track

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&style=flat-square)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white&style=flat-square)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white&style=flat-square)](https://vitejs.dev)
[![Node.js](https://img.shields.io/badge/Node.js-24-5FA04E?logo=node.js&logoColor=white&style=flat-square)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white&style=flat-square)](https://expressjs.com)
[![Sequelize](https://img.shields.io/badge/Sequelize-6-52B0E7?logo=sequelize&logoColor=white&style=flat-square)](https://sequelize.org)
[![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white&style=flat-square)](https://www.mysql.com)
[![Claude](https://img.shields.io/badge/Claude_API-Haiku-D97757?logo=anthropic&logoColor=white&style=flat-square)](https://docs.claude.com)
[![License](https://img.shields.io/badge/License-Private-red?style=flat-square)]()

</div>

---

## 📖 About

**EquiTrack** is the Applicant Tracking System module of the EquiSuite ERP. It manages the recruitment pipeline, from an approved MRF (Manpower Requisition Form) to batch endorsement for training or direct department hire.

Built for the **Recruitment department**, it handles:
- 🎯 Pooling applicants against approved MRFs
- 📋 Screening and interviews (calendar invites and email invitations, onsite or Google Meet)
- 📄 201 document collection and verification
- 🔁 Withdrawing applicants or moving them to another MRF
- 🚀 Batch endorsement to training or direct to the department
- 📊 MRF headcount stats and a Kanban view of each pool

### ✨ Features

| Feature | What it does |
|---|---|
| **Applicant search** | Step 1 of *Pool Applicant* is one combobox: search by name, mobile (09… or +63…) or email, or open the list to browse recent applicants. Shows whether a CV is on file. |
| **AI CV parsing** | Upload a PDF or Word CV (`.pdf`, `.doc`, `.docx`). Claude reads it and fills in the name, mobile, email and city, and suggests the best-fitting open MRF position. There's a daily limit, set by `AI_DAILY_LIMIT`. |
| **CSV import** | Bulk-add applicants from a CSV: download the template, check the file, then commit. Each row needs first name, last name and an `09XXXXXXXXX` mobile. |
| **Interviews** | Schedule an interview with a recruiter as interviewer, **onsite** (the site's address is filled in) or **Google Meet** (paste an `https://` Meet link). Download an `.ics` calendar invite. |
| **Interview emails** | Booking an interview emails the invitation to the applicant automatically. *Send Email Invite* resends it. The email has the EquiServe Recruitment signature and the full site address, or the Meet link. |
| **201 documents** | The 10-document checklist is created when an applicant is pooled. Upload from the sidebar or the top *Upload 201 document* button (it picks the first missing one), then *View & Verify* or reject each file. |
| **Mark withdrawn** | Release an applicant from the Kanban drawer with an optional reason; they move out of the active pool. |
| **Move to another MRF** | From the applicant record, move an applicant to another approved MRF. In one transaction the old application is marked `moved` and a new pooled application (with its 201 checklist) is created. |
| **Audit log** | Key actions (pooling, stage changes, interviews, 201 documents, imports, batch endorsements) are written to `audit_logs`. |

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19 + TypeScript + Vite, React Router, Axios, lucide-react icons |
| **Styling** | Plain CSS with design tokens (`frontend/src/styles/tokens.css`) |
| **Backend** | Node.js + Express 5 (plain JavaScript, CommonJS) |
| **ORM** | Sequelize 6 + sequelize-cli migrations |
| **Database** | MySQL 8 |
| **Auth** | JWT + RBAC (super_admin / admin / recruiter), site scoping |
| **AI** | Claude API (`@anthropic-ai/sdk`) for CV parsing |
| **Files** | multer uploads; `pdf-parse` and `word-extractor` to read CVs; `csv-parse` and `exceljs` for imports |

---

## 📁 Project Structure

```
EquiTrack/
├── backend/                    # Express API (port 7550)
│   ├── src/
│   │   ├── app.js              # Express app, CORS, routes
│   │   ├── server.js           # Starts the server
│   │   ├── config/             # Sequelize config, upload paths, recruitment contacts & site addresses
│   │   ├── controllers/        # Request handlers (AI, applicants, import, …)
│   │   ├── middlewares/        # Auth, RBAC, site scoping, uploads
│   │   ├── migrations/         # DB migrations
│   │   ├── models/             # Sequelize models
│   │   ├── routes/             # API endpoints
│   │   ├── seeders/            # Test data
│   │   ├── services/           # AI (Claude), CV text, audit, auth, email (interview invites)
│   │   └── utils/              # CV field cleanup, .ics invites
│   ├── uploads/                # CVs and 201 files (not in git; staging uses storage/ via UPLOAD_DIR)
│   ├── .env.example
│   ├── .sequelizerc
│   ├── Dockerfile
│   └── package.json
│
├── frontend/                   # React SPA (port 5227)
│   ├── public/                 # Logos, icons
│   ├── src/
│   │   ├── api/                # Axios client + API calls
│   │   ├── components/         # Reusable UI (combobox, drawers, modals)
│   │   ├── context/            # Auth context
│   │   ├── pages/              # Route pages
│   │   ├── routes/             # Router config
│   │   ├── styles/             # CSS tokens
│   │   └── types/              # TS types
│   ├── Dockerfile
│   ├── vite.config.ts
│   └── package.json
│
├── ecosystem.staging.config.js # PM2 config for staging (reads .env.staging)
└── .htaccess                   # Stops Apache from serving this folder
```

> ⚠️ **Each folder has its own `node_modules`.** There's no root workspace, so run `npm install` in `backend/` and in `frontend/` separately.

---

## 🚀 Getting Started (local development)

### Prerequisites
- **Node.js** ≥ 20 (tested on v24)
- **MySQL** ≥ 8
- **Git**
- A **Claude API key**, only if you need AI CV parsing

### 1️⃣ Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `.env` (see [Environment variables](#-environment-variables)). The minimum is:
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=equitrack
DB_USER=root
DB_PASSWORD=<your-password>
DB_DIALECT=mysql
JWT_SECRET=<long-random-string>
```

Create the database, then run the migrations and seeders:
```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS equitrack;"
npm run db:migrate
npm run db:seed
```

Start the API (it reloads on changes):
```bash
npm run dev
```

### 2️⃣ Frontend

```bash
cd frontend
npm install
echo "VITE_API_URL=http://localhost:7550" > .env
npm run dev
```

Open http://localhost:5227. The seeded users must change their password on first login.

### 🐳 Docker (laptop)

The Dockerfiles for `backend/` and `frontend/` are in the repo. `docker-compose.yml` is kept **out** of git, so ask the team for it. It starts three containers: `equitrack-db` (MySQL 8, host port 3309), `equitrack-backend` (nodemon, port 7550) and `equitrack-frontend` (vite dev server, port 5227). Start it with an env file:
```bash
docker compose --env-file .env.docker up -d --build
```
After changing `package.json`, rebuild with `--build -V` so the containers get fresh `node_modules`.

---

## 🌐 Ports

| Service | URL |
|---|---|
| **Frontend** | http://localhost:5227 |
| **Backend API** | http://localhost:7550 |
| **Health Check** | http://localhost:7550/api/health |

---

## ⚙️ Environment variables

Backend settings are read from `backend/.env` locally, or from `.env.staging` on the staging server. **Never commit a real `.env` file**: `.gitignore` blocks them, and only `.env.example` belongs in git.

| Variable | Required | Purpose |
|---|---|---|
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_DIALECT` | ✅ | MySQL connection |
| `JWT_SECRET` | ✅ | Signs login tokens. Use a long random string, different per environment |
| `JWT_EXPIRES_IN` | | Token lifetime (default `8h`) |
| `NODE_ENV` | | `development`, `staging` or `production` |
| `HOST`, `PORT` | | Where the API listens (default `127.0.0.1:7550`). On staging only the frontend's proxy reaches it |
| `UPLOAD_DIR` | | Folder for CVs and 201 files (default `backend/uploads`) |
| `CORS_ORIGINS` | | Extra allowed frontend origins, comma-separated (for example the LAN address). `localhost:5227` and `127.0.0.1:5227` are always allowed |
| `ANTHROPIC_API_KEY` | for AI | Claude API key. Server-side only, never in the frontend |
| `CLAUDE_MODEL` | | Claude model for CV parsing; staging uses `claude-haiku-5-5` |
| `AI_DAILY_LIMIT` | | Max CVs parsed per day (default `200`); resets at midnight Manila time |
| `EMAIL_API_URL`, `EMAIL_API_KEY` | for email | The office email API used for interview invitations. Without them, emails are skipped |
| `EMAIL_API_TIMEOUT_MS` | | Email API timeout (default `8000`) |
| `RECRUITMENT_DEPT_EMAIL` | | The *From* address of interview emails |
| `EMAIL_REDIRECT_TO` | | Sends **every** email to this one inbox instead of the applicant. Set it on staging before UAT |
| `EMAIL_LOGO_URL` | | Public `https://` URL of the logo in the email signature. Without it, a text logo is used |
| `EMAIL_SIGNATURE_IMAGE_URL` | | URL of the whole recruitment signature as one picture (`frontend/public/email/equiserve-signature.png`). When set, it replaces the HTML signature. Recipients' mail clients must be able to reach it, so use a public `https://` address in production |
| `AUTH_DEV_BYPASS` | | `true` + `NODE_ENV=development` logs every request in as super admin. **Never on staging or live** |

Frontend: `VITE_API_URL`, the backend URL. It's read at **build** time, so rebuild after changing it. On staging it's **empty** (`frontend/.env.staging`): the app calls `/api` on its own address and vite preview proxies it to the API, so there are no CORS problems.

---

## 🖥️ Staging server (PM2)

Staging runs on the shared sandbox server under **PM2**, as the `webadmin` user, against the **shared** MySQL on port 3306. `ecosystem.staging.config.js` starts two apps and loads `.env.staging` into the API:

| PM2 app | What it runs | Port |
|---|---|---|
| `equitrack-api` | `node src/server.js`, listening on `127.0.0.1` only | 7550 |
| `equitrack-web` | `vite preview` of the built `frontend/dist`, proxying `/api` to the API | 5227 |

First start:
```bash
sudo -u webadmin pm2 start ecosystem.staging.config.js
sudo -u webadmin pm2 save
```

**Deploy (recommended):** one command, in the safe order: migrations → frontend build → API restart with the current `.env.staging` → wait until the API answers → web restart.
```bash
bash scripts/deploy-staging.sh                  # everything
bash scripts/deploy-staging.sh --skip-migrate   # no new migrations
bash scripts/deploy-staging.sh --skip-build     # backend-only change
```
It stops at the first problem, and refuses to deploy a build with a hardcoded API address (`:7550`). Then hard-refresh the browser (**Ctrl+Shift+R**). Open tabs keep running the old JavaScript until you do.

**By hand**, in this order:

1. After a **backend code** change:
   ```bash
   sudo -u webadmin pm2 restart equitrack-api
   ```
2. After changing **`.env.staging`**, a plain restart keeps the **old** values. Use:
   ```bash
   sudo -u webadmin pm2 restart ecosystem.staging.config.js --only equitrack-api --update-env
   ```
3. **Wait about 15 seconds** after an API restart (it connects to the database first). Logging in too early fails with `ECONNREFUSED` in the web log. Check it's up with `curl -sS http://127.0.0.1:7550/api/health`.
4. After a **frontend** change:
   ```bash
   cd frontend && npm run build:staging
   sudo -u webadmin pm2 restart equitrack-web
   ```
   `build:staging` ignores any `VITE_API_URL` in your shell, so a stray value can no longer be baked into the build.

After adding a **migration**, load `.env.staging` in a subshell so its variables don't leak into your shell:
```bash
( set -a && . ./.env.staging && cd backend && npm run db:migrate )
```

Check:
```bash
sudo -u webadmin pm2 status
curl -sS http://127.0.0.1:7550/api/health
```
Logs: `sudo -u webadmin pm2 logs equitrack-api --lines 50`.

> ⚠️ **Memory:** this box is shared (8 GB). When it runs out, `earlyoom` kills processes, and the shared MySQL has gone down before, with every app on the server. Check `free -h` and `journalctl --since "1 hour ago" | grep -i earlyoom` when things get slow.

The old **Docker** stack (own MySQL in the `equitrack_db_data` volume, host port 3309) is no longer used on staging. **Never run both:** they use the same ports, 7550 and 5227.

---

## 🔌 API overview

Every route except login and health needs `Authorization: Bearer <token>`.

| Area | Endpoints |
|---|---|
| **Auth** `/api/auth` | `POST /login` · `GET /me` · `POST /change-password` · `GET /interviewers` |
| **MRFs** `/api/mrfs` | `GET /` · `GET /:id` · `POST /:id/endorse-batch` |
| **Applications** `/api/applications` | `GET /mrf/:mrfId` · `GET /:id` · `PATCH /:id/stage` · `PATCH /:id/release` · `POST /:id/schedule-interview` · `POST /:id/send-email` · `GET /:id/interview.ics` · `POST /:id/move` |
| **Applicants** `/api/applicants` | `GET /search?q=` · `POST /pool` · `POST /parse-cv` · `GET /import/template` · `POST /import/check` · `POST /import/commit` |
| **201 Documents** `/api/documents` | `GET /application/:applicationId` · `PATCH /:id` · `POST /:id/upload` |
| **Files** `/api/files` | `GET /*filePath` (opens an uploaded CV or 201 file, login required) |

---

## 🔑 Roles & Access

| Role | Scope |
|---|---|
| **super_admin** | All sites, all MRF pools |
| **admin** | Own site, all MRF pools |
| **recruiter** | Own site, assigned MRF pools only |

---

## 📋 Recruitment Pipeline

```
Pooled → Initial Interview → Final Interview → Job Offer → Ready to Endorse
                                                                  ↓
                                                    ┌─────────────┴─────────────┐
                                                    │                           │
                                              With training               Direct to dept
                                                    │                           │
                                              Batch endorsement         Department endorsement
                                                    │                           │
                                                    ▼                           ▼
                                                Training                    Hire
```

> The **Job Offer** column is hidden from the Kanban board for now; the stage still exists in the data.

**Key rules:**
- Passing the **final interview** counts toward MRF headcount
- MRFs can go **over** the requested headcount (allowed)
- **201 documents** don't block interviews, offers or training, only the EID
- **Expired 201 docs** trigger HIL (Human In The Loop): Recruitment decides

---

## 📄 201 Requirements (10 documents)

1. TOR (Transcript of Records)
2. Diploma
3. PSA Birth Certificate
4. NBI Clearance
5. SSS
6. PhilHealth
7. Pag-IBIG
8. TIN
9. Cedula (Community Tax Certificate)
10. Police Clearance

---

## 🔗 Integration

**EquiSource** (the MRF module) is the upstream parent. EquiTrack keeps a **hard FK** to `equisource.mrfs` and syncs:
- Read: requested headcount, position, track, type, needed-by
- Write: passed-final count, released-seat events

---

## 🔒 Repo rules

- **Never commit secrets**: `.env*` (except `.env.example`), API keys, `*.pem` and `*.key` files, credential JSON.
- **Never commit applicant data**: `uploads/`, CVs, CSV/Excel imports, SQL dumps. These are personal information.
- **Setup guides and handoff notes stay out of the repo**: every `*.md` except READMEs is git-ignored because they hold server-specific details. Share them directly with the team.
- **Never run `npm audit fix --force`.** It once downgraded Sequelize 6 → 3 and broke the backend. Plain `npm audit fix` is safe.

---

## 📝 License

**Private**: internal EquiSuite ERP module. Not for public distribution.

---

<div align="center">

**Built for EquiServe** · Recruitment Department

</div>
