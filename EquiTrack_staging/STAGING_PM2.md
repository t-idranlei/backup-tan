> **Update, Dec 7, 2026, 17:20 (done by IT / server admin): EquiTrack is on PM2 again, and Docker is being removed from this server for EquiTrack.**
> - The data from the Docker database (92 applicants, 830 documents, 90 interviews, everything up to Dec 4) was copied into the shared MySQL database `equitrack`. All row counts match. Backups of both databases are in `/home/webadmin/equitrack-db-backups/` (webadmin only).
> - `equitrack-api` runs from your latest commit (`bf63130`) with backend packages installed on the server (`npm ci`, so `axios` is there now). It listens on `0.0.0.0:7550` (`HOST` in `ecosystem.staging.config.js`) so the current frontend keeps working.
> - `equitrack-web` still serves the **12:40 build**. The current code doesn't compile: `frontend/src/pages/ApplicationRecordPage.tsx` line ~252 (the new `.ics` download button) gives `TS2657: JSX expressions must have one parent element`. Fix it on your laptop, then rebuild.
> - The `equitrack-db` container is being stopped and removed by the server admin. **Docker and sudo are admin-only from now on**, so ask IT for anything that needs sudo (Apache config for `/EquiTrack/`).
> - Next steps for you: Phases 2–5 of `EQUITRACK_SERVER_RULES_STEPS.md` (Apache at `/EquiTrack/`, API on 127.0.0.1, own DB user, uploads outside the web folder). Develop on your laptop and push to GitHub, not on the server.

# EquiTrack staging on 10.11.1.135: now runs without Docker

**Changed 2026-12-07.** The Docker setup (its own MySQL, the vite dev server, nodemon polling every second) used too much memory on this shared 8 GB server. It helped push the server out of memory on Dec 4 and Dec 7. On Dec 7 the main MySQL went down, and every app on the server with it.

EquiTrack now runs like the other apps on this server:

| Part | Before (Docker) | Now |
| ---- | --------------- | --- |
| Database | Own MySQL container on port 3309 | Shared MySQL on port 3306, database `equitrack` |
| Backend | nodemon in a container, port 7550 | pm2 app `equitrack-api` (`node src/server.js`, `NODE_ENV=production`), port 7550 |
| Frontend | vite dev server in a container, port 5227 | Built files in `frontend/dist`, served by pm2 app `equitrack-web` (`vite preview`), port 5227 |
| Memory | about 0.7–1 GB | about 275 MB |

The address is the same: **http://10.11.1.135:5227**. Settings still come from `.env.staging`. Test users are unchanged (see `HANDOFF.md` §4).

## Please don't start the Docker stack on this server again

`docker compose up` would bring back the second MySQL and the dev servers. Develop on your laptop with Docker as `HANDOFF.md` §3 describes, then update staging here.

## Updating staging after a code change

Frontend change (rebuild, then restart the web server):
```bash
cd /var/www/html/EquiTrack/frontend
set -a; . ../.env.staging; set +a; npm run build
pm2 restart equitrack-web
```

Backend change:
```bash
pm2 restart equitrack-api
```

New migration or seeder:
```bash
cd /var/www/html/EquiTrack/backend
set -a; . ../.env.staging; set +a; export NODE_ENV=production
npx sequelize-cli db:migrate
```

New backend package: `npm install` in `backend/` on the server, then `pm2 restart equitrack-api`. Never use `npm audit fix --force`.

Logs and status:
```bash
pm2 logs equitrack-api
pm2 status
```

The pm2 setup is in `ecosystem.staging.config.js`. It reads `.env.staging`, so keep secrets in that file only.

## Data

- The new `equitrack` database was built fresh from the 16 migrations and the seeders: 4 users, 5 MRFs, 83 applicants.
- The old container database (Docker volume `equitrack_db_data`, 92 applicants) has **not** been deleted. If test data you added there matters, export it with sudo and import it into the shared MySQL.

## Security: still to do

1. ✅ **Done 12:42 Dec 7: Apache can no longer serve this folder.** `/var/www/html/EquiTrack` is inside the web root, so `.env.staging`, `.env.docker` (Claude API key, DB passwords, JWT secret) and `GOOGLE_CLOUD_API_GUIDE.txt` could be downloaded over http and https. The logs show no outside downloads. Two blocks are now in place:
   - `.htaccess` with `Require all denied` (the http site honours it);
   - the folder is `chmod 770` (`drwxrwx---`), so Apache's `www-data` user can't read it on the https site, which ignores `.htaccess`.

   Keep the folder at 770. Everything that needs it (pm2, VS Code, Claude Code) runs as `webadmin`.
2. **Rotate the Claude API key.** Create a new key in the Claude Console, put it in `.env.staging`, delete the old key, then reload the settings:
   ```bash
   cd /var/www/html/EquiTrack && pm2 restart ecosystem.staging.config.js --only equitrack-api --update-env
   ```
