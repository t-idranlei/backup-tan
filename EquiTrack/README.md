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
[![License](https://img.shields.io/badge/License-Private-red?style=flat-square)]()

</div>

---

## 📖 About

**EquiTrack** is the Applicant Tracking System module of the EquiSuite ERP. It manages the recruitment pipeline from approved MRF (Manpower Requisition Form) endorsement all the way to batch endorsement for training or direct department hire.

Designed for the **Recruitment department**, it handles:
- 🎯 Pooling applicants against approved MRFs
- 📋 Screening, interviews, and job offers
- 📄 201 document collection and verification
- 🚀 Batch endorsement to training or direct to department
- 📊 Real-time recruitment dashboard

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React + TypeScript + Vite |
| **Styling** | Vanilla CSS (design tokens) |
| **Backend** | Node.js + Express (plain JS) |
| **ORM** | Sequelize |
| **Database** | MySQL |
| **Auth** | JWT + RBAC (super_admin / admin / recruiter) |

---

## 📁 Project Structure

\`\`\`
EquiTrack/
├── backend/                    # Express API
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/             # Sequelize config
│   │   ├── controllers/        # Request handlers
│   │   ├── middlewares/        # Auth, RBAC, site scoping
│   │   ├── migrations/         # DB migrations
│   │   ├── models/             # Sequelize models
│   │   ├── routes/             # API endpoints
│   │   ├── seeders/            # Mock data
│   │   ├── services/           # Business logic
│   │   └── utils/              # Helpers
│   ├── .env.example
│   ├── .sequelizerc
│   └── package.json
│
└── frontend/                   # React SPA
    ├── src/
    │   ├── api/                # Axios + API calls
    │   ├── components/         # Reusable UI
    │   ├── context/            # Auth context
    │   ├── hooks/              # Custom hooks
    │   ├── pages/              # Route pages
    │   ├── routes/             # Router config
    │   ├── styles/             # CSS tokens + base
    │   ├── types/              # TS types
    │   └── utils/              # Helpers
    ├── .env.example
    ├── vite.config.ts
    └── package.json
\`\`\`

> ⚠️ **Each folder has its own \`node_modules\`** — no root workspace. Run \`npm install\` separately in each.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** ≥ 20 (tested on v24)
- **MySQL** ≥ 8
- **Git**

### 1️⃣ Backend Setup

\`\`\`bash
cd backend
npm install
copy .env.example .env      # Windows
# cp .env.example .env      # Linux/Mac
\`\`\`

Edit \`.env\` with your MySQL credentials:
\`\`\`env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=equitrack
DB_USER=root
DB_PASSWORD=
DB_DIALECT=mysql
JWT_SECRET=<your-secret>
\`\`\`

Create database:
\`\`\`bash
mysql -u root -e "CREATE DATABASE IF NOT EXISTS equitrack;"
\`\`\`

Run migrations + seeds:
\`\`\`bash
npm run db:migrate
npm run db:seed
\`\`\`

Start backend:
\`\`\`bash
npm run dev
\`\`\`

### 2️⃣ Frontend Setup

\`\`\`bash
cd frontend
npm install
copy .env.example .env
npm run dev
\`\`\`

---

## 🌐 Ports

| Service | URL |
|---|---|
| **Frontend** | http://localhost:5227 |
| **Backend API** | http://localhost:7550 |
| **Health Check** | http://localhost:7550/api/health |

---

## 🔑 Roles & Access

| Role | Scope |
|---|---|
| **super_admin** | All sites, all MRF pools |
| **admin** | Own site, all MRF pools |
| **recruiter** | Own site, assigned MRF pools only |

---

## 📋 Recruitment Pipeline

\`\`\`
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
\`\`\`

**Key rules:**
- Passing the **final interview** counts toward MRF headcount
- MRFs can go **over requested** (allowed)
- **201 documents** don't block interviews, offers, or training — only the EID
- **Expired 201 docs** trigger HIL (Human In The Loop) — Recruitment decides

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

**EquiSource** (MRF module) is the upstream parent. EquiTrack maintains a **hard FK** to \`equisource.mrfs\` and syncs:
- Read: requested headcount, position, track, type, needed-by
- Write: passed-final count, released-seat events

See [Subtasks](docs/PROJECT.md) for the full integration plan.

---

## 📝 License

**Private** — Internal EquiSuite ERP module. Not for public distribution.

---

<div align="center">

**Built for EquiServe** · Recruitment Department

</div>