# EquiTrack: follow the new server rules (eqs-pccfinder2)

> Written Dec 7, 2026, after the team notice "rules for the application server". It replaces the Docker setup **and** the PM2 setup with `vite preview` that EquiTrack used today. The target is the standard setup: **built frontend served by Apache, backend under PM2 on 127.0.0.1, shared MySQL, everything reached through `https://dio.equicomservices.com/EquiTrack/`.** It's the same pattern `equicore` already uses on this server.

## Where EquiTrack stands now

| Rule | EquiTrack today | Fix in |
|---|---|---|
| No Docker on the server | ❌ `equitrack-db` container still running (port 3309); images, volume and `docker-compose.yml` still here | Phase 1 |
| No dev servers | ❌ PM2 app `equitrack-web` runs `vite preview`; the Docker backend used `nodemon` | Phases 1, 3 |
| Develop, build, test on your computer | ❌ code has been edited, built and tested on the server (VS Code server, Claude Code) | Phase 2 onward |
| Frontend = static files via Apache | ❌ served on port 5227; `/EquiTrack/` isn't routed in Apache yet | Phases 2, 3 |
| Backend under PM2, production, 300M | ✅ `equitrack-api` (stopped right now), `NODE_ENV=production`, `max_memory_restart` 300M | Phase 3 |
| Apps listen on 127.0.0.1 only | ❌ `server.js` listens on all addresses, port 7550 open to the network | Phase 2 |
| Shared MySQL, own DB **and own user** | ⚠️ own database `equitrack`, but connects as the shared `admindb` user | Phase 3 |
| Uploads outside the web folder, logged-in only | ❌ `backend/uploads` is inside `/var/www/html`, and `/uploads` is served to **anyone** without login | Phases 2, 3 |
| Hosted AI with a spend limit | ✅ Claude API (Haiku). Confirm the spend limit in the Console; `openai` (Ollama leftover) still installed | Phase 5 |
| Folder `chmod 770`, `.env` returns 403 | ⚠️ folder is 770 but group `webadmin`, so Apache can't read `frontend/dist` once it serves it | Phase 3 |
| No `npm audit fix --force` | ✅ | — |
| Delete unused folders, builds, logs | ❌ `frontend/node_modules` (184 MB), dev packages, Docker files, a crash-loop log | Phase 5 |

The phases go in order. EquiTrack is **offline** from Phase 1 until Phase 4, about the time it takes you to do Phases 2–3.

---

## Phase 0: save your work first (server, 2 minutes)

The server has uncommitted work: the README, the email fixes and your interview-email feature. Development is moving to your laptop, so push it to GitHub now:
```bash
cd /var/www/html/EquiTrack && git add -A && git status --short
```
Check that the list has no `.env`, `*_STEPS.md` or uploads, then:
```bash
git commit -m "Interview email, email service fix, README" && git push origin main
```

## Phase 1: stop what breaks the rules (server, needs sudo)

**1.1 (optional) Keep a copy of the old Docker database** (92 applicants). The container is still running, so this works without sudo. The file is readable only by you:
```bash
cd /var/www/html/EquiTrack && U=$(grep '^DB_USER=' .env.staging | cut -d= -f2-) && MYSQL_PWD=$(grep '^DB_PASSWORD=' .env.staging | cut -d= -f2-) mysqldump -h 127.0.0.1 -P 3309 -u "$U" --single-transaction --no-tablespaces equitrack > ~/equitrack-db-backups/docker-equitrack-$(date +%Y%m%d).sql && chmod 600 ~/equitrack-db-backups/docker-equitrack-*.sql && ls -la ~/equitrack-db-backups/
```

**1.2 Remove the Docker containers, volume and images.** `-v` deletes the Docker database volume for good, so do 1.1 first if you want it:
```bash
cd /var/www/html/EquiTrack && sudo docker compose --env-file .env.staging down -v --rmi local
```
Check that nothing EquiTrack is left:
```bash
sudo docker ps -a --filter name=equitrack
```
```bash
sudo docker volume ls | grep -i equitrack
```

**1.3 Remove the `vite preview` app and clear the crash-loop logs:**
```bash
pm2 delete equitrack-web && pm2 flush equitrack-api && pm2 save
```
Leave `equitrack-api` **stopped** until Phase 4. Started now, it would listen on the network without Apache in front.

---

## Phase 2: code changes (on your laptop)

Clone or pull `Equicom-Services/EquiTrack2` on your laptop, make these changes there, and test them with your laptop's Docker setup.

### 2.1 Backend listens on 127.0.0.1: replace `backend/src/server.js`
```js
require('dotenv').config();
const app = require('./app');

// Apache is the only way in: the API listens on 127.0.0.1 unless HOST says otherwise.
const PORT = Number(process.env.PORT) || 7550;
const HOST = process.env.HOST || '127.0.0.1';

app.listen(PORT, HOST, () => {
  console.log(`EquiTrack backend listening on http://${HOST}:${PORT}`);
});
```

### 2.2 Uploads outside the web folder: new file `backend/src/config/paths.js`
```js
const path = require('path');

// Where CVs and 201 files are stored. On the server this is UPLOAD_DIR from .env,
// a folder OUTSIDE /var/www/html, so Apache can never serve the files directly.
// On a laptop it falls back to backend/uploads.
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));

// The database stores paths as "uploads/<folder>/<file>". These two helpers convert
// between that stored form and the real file on disk.
function toStoredPath(fullPath) {
  return `uploads/${path.relative(UPLOAD_DIR, fullPath).replace(/\\/g, '/')}`;
}

function resolveStoredPath(stored) {
  const rel = String(stored || '').replace(/^\/+/, '').replace(/^uploads\//, '');
  const full = path.resolve(UPLOAD_DIR, rel);
  // Blocks "../" tricks: the file must be inside UPLOAD_DIR.
  return full.startsWith(UPLOAD_DIR + path.sep) ? full : null;
}

module.exports = { UPLOAD_DIR, toStoredPath, resolveStoredPath };
```

Then point the three places that save files at it.

**`backend/src/middlewares/upload.js`**, replace:
```js
const UPLOAD_BASE = path.join(__dirname, "..", "..", "uploads");
```
with:
```js
const UPLOAD_BASE = require("../config/paths").UPLOAD_DIR;
```

**`backend/src/controllers/applicantController.js`** (the `saveCv` function):
- replace `const BACKEND_ROOT = path.join(__dirname, "..", "..");` with:
  ```js
  const { UPLOAD_DIR, toStoredPath } = require("../config/paths");
  ```
- replace `const folderPath = path.join(BACKEND_ROOT, "uploads", folderName);` with:
  ```js
  const folderPath = path.join(UPLOAD_DIR, folderName);
  ```
- replace `return path.relative(BACKEND_ROOT, fullPath).replace(/\\/g, "/");` with:
  ```js
  return toStoredPath(fullPath);
  ```

**`backend/src/controllers/documentController.js`**:
- below `const path = require("path");` add:
  ```js
  const { toStoredPath } = require("../config/paths");
  ```
- in `uploadDocument`, replace the 3-line `const relativePath = path.relative(...)...replace(...)` with:
  ```js
  const relativePath = toStoredPath(req.file.path);
  ```

The stored paths keep the same form (`uploads/<folder>/<file>`), so existing database rows still work.

### 2.3 Files for logged-in users only: `backend/src/app.js`
Below `const applicantRoutes = require ('./routes/applicantRoutes');` add:
```js
const auth = require('./middlewares/auth');
const { resolveStoredPath } = require('./config/paths');
```
Replace:
```js
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
```
with:
```js
// Uploaded files (CVs, 201 documents) are personal data: logged-in users only.
app.get('/api/files/*filePath', auth, (req, res) => {
  const full = resolveStoredPath([].concat(req.params.filePath).join('/'));
  if (!full) return res.status(400).json({ error: 'Invalid file path' });
  res.sendFile(full, { dotfiles: 'deny' }, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'File not found' });
  });
});
```
A request without a valid login gets 401, and a path that tries to leave the upload folder (`../`) gets 400. Any logged-in user from any site can open any file. Add a site check later if that matters.

### 2.4 Frontend under `/EquiTrack/`

**`frontend/vite.config.ts`**: build for the subfolder, keep `/` for `npm run dev`. Replace `export default defineConfig({` with:
```ts
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/EquiTrack/" : "/",
```
and the last line `});` with `}));`.

**`frontend/src/routes/AppRoutes.tsx`**: add `Link` to the `react-router-dom` import. Replace `<a href="/mrfs">Go to Open MRFs</a>` with:
```tsx
<Link to="/mrfs">Go to Open MRFs</Link>
```
and the closing `]);` of `createBrowserRouter([` with:
```tsx
], { basename: import.meta.env.BASE_URL });
```

**`frontend/src/api/client.ts`**: files now need the login token, so a plain link can't open them. Replace the whole `fileUrl` function (and its 2 comment lines) with:
```ts
// Opens an uploaded file (CV, 201 document) in a new tab. The API only serves files
// to logged-in users, so it's fetched with the token instead of linked directly.
export async function openFile(storedPath: string): Promise<void> {
  const tab = window.open("", "_blank"); // open first, so pop-up blockers allow it
  try {
    const res = await api.get(`/api/files/${storedPath.replace(/^\/+/, "")}`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (err) {
    tab?.close();
    throw err;
  }
}
```
In the same file, make the 401 redirect respect the subfolder. Replace:
```ts
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
```
with:
```ts
      if (!window.location.pathname.endsWith('/login')) {
        window.location.href = `${import.meta.env.BASE_URL}login`;
```

**`frontend/src/pages/ApplicationRecordPage.tsx`**: change the import to `import { openFile, api, extractError } from "../api/client";`. Replace the `View CV ↗` link (`<a className="btn-outline" href={fileUrl(...)} ...>View CV ↗</a>`) with:
```tsx
<button
  type="button"
  className="btn-outline"
  title={app.applicant.cv_original_name || undefined}
  aria-label="View CV (opens in a new tab)"
  onClick={() => openFile(app.applicant!.cv_file_path!).catch((e) => alert(extractError(e)))}
>
  View CV ↗
</button>
```

### 2.5 Test on your laptop, then build
1. Run it with Docker as usual. Check that login works, that **View CV** opens the file, and that a file URL opened without logging in gives 401.
2. Build the frontend for the server. Run this **on your laptop**:
```bash
cd frontend && VITE_API_URL=/EquiTrack npm run build
```
`VITE_API_URL=/EquiTrack` makes every API call go to `/EquiTrack/api/...` on the same site, which Apache passes to the backend.
3. Check with `npm run lint`, then commit and push.

---

## Phase 3: first-time setup on the server (sudo, maybe with the server admin)

**3.1 Folder permissions.** It's `770` already, but Apache (`www-data`) must be in the folder's group to read `frontend/dist`. Lock the env files to you only:
```bash
sudo chgrp www-data /var/www/html/EquiTrack && chmod 770 /var/www/html/EquiTrack && chmod 600 /var/www/html/EquiTrack/.env* && stat -c '%A %U:%G %n' /var/www/html/EquiTrack
```
Expected: `drwxrwx--- webadmin:www-data /var/www/html/EquiTrack`.

**3.2 Upload folder outside the web folder:**
```bash
sudo mkdir -p /srv/equitrack/uploads && sudo chown -R webadmin:webadmin /srv/equitrack && chmod 700 /srv/equitrack /srv/equitrack/uploads
```
`backend/uploads` is empty today, so there's nothing to move.

**3.3 Own database user.** Pick a new long password. Don't reuse the `admindb` one:
```bash
sudo mysql
```
```sql
CREATE USER 'equitrack'@'localhost' IDENTIFIED BY '<new-long-password>';
CREATE USER 'equitrack'@'127.0.0.1' IDENTIFIED BY '<new-long-password>';
GRANT ALL PRIVILEGES ON equitrack.* TO 'equitrack'@'localhost';
GRANT ALL PRIVILEGES ON equitrack.* TO 'equitrack'@'127.0.0.1';
FLUSH PRIVILEGES;
EXIT;
```

**3.4 `backend/.env` on the server.** The backend reads `backend/.env`. Start from `.env.staging`, then edit it. Nothing gets printed:
```bash
cd /var/www/html/EquiTrack && cp .env.staging backend/.env && chmod 600 backend/.env && nano backend/.env
```
Make sure these lines are set, and delete the commented Ollama lines:
```env
NODE_ENV=production
HOST=127.0.0.1
PORT=7550
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=equitrack
DB_USER=equitrack
DB_PASSWORD=<the new password from 3.3>
CORS_ORIGINS=https://dio.equicomservices.com
UPLOAD_DIR=/srv/equitrack/uploads
```
Keep `JWT_SECRET`, `JWT_EXPIRES_IN`, `ANTHROPIC_API_KEY`, `CLAUDE_MODEL`, `AI_DAILY_LIMIT` and the `EMAIL_*` lines as they are. **Remove `VITE_API_URL`**: the frontend is built on your laptop now.

**3.5 `ecosystem.config.js`** (the standard file, replacing `ecosystem.staging.config.js`):
```bash
nano /var/www/html/EquiTrack/ecosystem.config.js
```
```js
// PM2: pm2 start /var/www/html/EquiTrack/ecosystem.config.js && pm2 save
// All other settings live in backend/.env.
module.exports = {
  apps: [
    {
      name: 'equitrack-api',
      cwd: '/var/www/html/EquiTrack/backend',
      script: 'src/server.js',
      env: { NODE_ENV: 'production', HOST: '127.0.0.1', PORT: 7550 },
      max_memory_restart: '300M',
      restart_delay: 3000,
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
    },
  ],
};
```
Remove the old PM2 entry, which still points to the staging config:
```bash
pm2 delete equitrack-api && pm2 save
```

**3.6 Apache**, the same pattern as `equicore`. Create the two files:
```bash
mkdir -p /var/www/html/EquiTrack/deploy && nano /var/www/html/EquiTrack/deploy/apache-equitrack.conf
```
```apache
# EQUITRACK (Applicant Tracking System)
# Public at https://dio.equicomservices.com/EquiTrack/
# Backend: PM2 "equitrack-api" on 127.0.0.1:7550 (settings in backend/.env)
# Included by ONE line in /etc/apache2/sites-enabled/equispring-ssl.conf:
#     Include /var/www/html/EquiTrack/deploy/apache-equitrack.conf

# CV parsing can take up to ~3 minutes, hence timeout=200.
ProxyPass        /EquiTrack/api/ http://127.0.0.1:7550/api/ retry=0 connectiontimeout=5 timeout=200
ProxyPassReverse /EquiTrack/api/ http://127.0.0.1:7550/api/

RedirectMatch 301 ^/EquiTrack$ /EquiTrack/
Alias /EquiTrack /var/www/html/EquiTrack/frontend/dist

# The project sits inside the docroot: deny everything (.env files, backend/, guides)...
<Directory /var/www/html/EquiTrack>
    AllowOverride None
    Require all denied
</Directory>
# ...except the built frontend.
<Directory /var/www/html/EquiTrack/frontend/dist>
    Options -Indexes
    AllowOverride None
    Require all granted
    FallbackResource /EquiTrack/index.html
</Directory>
```
```bash
nano /var/www/html/EquiTrack/deploy/apache-equitrack-http-redirect.conf
```
```apache
# EQUITRACK: port 80 stub. Included in /etc/apache2/sites-enabled/000-default.conf.
RedirectMatch permanent ^/EquiTrack(/.*)?$ https://dio.equicomservices.com/EquiTrack$1

<Directory /var/www/html/EquiTrack>
    AllowOverride None
    Require all denied
</Directory>
```
Add the two `Include` lines. Back up first, like the other apps did:
```bash
sudo cp /etc/apache2/sites-enabled/equispring-ssl.conf /etc/apache2/sites-enabled/equispring-ssl.conf.bak.equitrack-$(date +%Y%m%d%H%M%S) && sudo cp /etc/apache2/sites-enabled/000-default.conf /etc/apache2/sites-enabled/000-default.conf.bak.equitrack-$(date +%Y%m%d%H%M%S)
```
```bash
sudo nano /etc/apache2/sites-enabled/equispring-ssl.conf
```
Below the line `Include /var/www/html/arrecon/deploy/apache-arrecon.conf`, add:
```apache
    Include /var/www/html/EquiTrack/deploy/apache-equitrack.conf
```
```bash
sudo nano /etc/apache2/sites-enabled/000-default.conf
```
Below the line `Include /var/www/html/arrecon/deploy/apache-arrecon-http-redirect.conf`, add:
```apache
    Include /var/www/html/EquiTrack/deploy/apache-equitrack-http-redirect.conf
```
Test, and only reload if it says `Syntax OK`. A broken config would take down all 20 apps:
```bash
sudo apachectl configtest && sudo systemctl reload apache2
```

---

## Phase 4: deploy and verify

**4.1 Transfer from your laptop.** Send built files and backend code only, never `node_modules`, uploads or `.env`. Use WSL or Git Bash on Windows:
```bash
rsync -av --delete frontend/dist/ webadmin@10.11.1.135:/var/www/html/EquiTrack/frontend/dist/
```
```bash
rsync -av --exclude node_modules --exclude uploads --exclude .env --exclude '.env.*' backend/src backend/package.json backend/package-lock.json webadmin@10.11.1.135:/var/www/html/EquiTrack/backend/
```

**4.2 Production packages on the server.** Only when `package.json` changed. This installs and doesn't build anything; ask the admin if even this isn't allowed:
```bash
cd /var/www/html/EquiTrack/backend && npm ci --omit=dev
```

**4.3 Start:**
```bash
pm2 start /var/www/html/EquiTrack/ecosystem.config.js && pm2 save
```

**4.4 Verify:**
1. Open **https://dio.equicomservices.com/EquiTrack/**, log in, open an MRF, and try **View CV** on someone with a CV.
2. `pm2 status` shows `equitrack-api` **online**. Its memory should settle near the 150 MB target.
3. Each `.env` gets **403**, and the API works through Apache:
```bash
for u in .env .env.staging backend/.env ecosystem.config.js; do echo "$(curl -sk -o /dev/null -w '%{http_code}' https://dio.equicomservices.com/EquiTrack/$u)  $u"; done
```
Expected: `403` for the first three. The last one gets `404` or `200` (the frontend's fallback page), which is fine, because the dist folder holds no secrets.
```bash
curl -sk https://dio.equicomservices.com/EquiTrack/api/health; echo
```
4. The backend is **not** reachable directly anymore. This should fail with "Couldn't connect":
```bash
curl -sS -m 5 http://10.11.1.135:7550/api/health; echo
```
5. A file URL without login gives 401:
```bash
curl -sk -o /dev/null -w '%{http_code}\n' https://dio.equicomservices.com/EquiTrack/api/files/uploads/x/y.pdf
```

**Updates later:** build on your laptop → `rsync` (4.1) → `pm2 restart equitrack-api`. Frontend-only changes need just the dist rsync, no restart.

**Database migrations:** `sequelize-cli` is a dev package, so it isn't installed on the server. Run migrations **from your laptop** through an SSH tunnel. In one terminal:
```bash
ssh -N -L 3307:127.0.0.1:3306 webadmin@10.11.1.135
```
In another, from your laptop's `backend/`:
```bash
DB_HOST=127.0.0.1 DB_PORT=3307 DB_NAME=equitrack DB_USER=equitrack DB_PASSWORD='<password>' NODE_ENV=production npx sequelize-cli db:migrate
```
That's one command. `backend/src/config/config.js` reads exactly these variables for `production`.

---

## Phase 5: clean up (server)

After Phase 4 works:
```bash
cd /var/www/html/EquiTrack && rm -rf frontend/node_modules && cd backend && npm uninstall openai && npm prune --omit=dev
```
```bash
cd /var/www/html/EquiTrack && rm -f ecosystem.staging.config.js docker-compose.yml .env.docker frontend/.env
```
- **`.env.staging`**: once `backend/.env` works, delete it (or move it to `~/equitrack-db-backups/` with `chmod 600`).
- The frontend source (`frontend/src`, `frontend/public`) isn't needed on the server anymore; only `frontend/dist` is. Delete it once your laptop is your working copy.
- The Dockerfiles and `docker-compose.yml` stay in **git** for laptop development. Only the server copy goes.
- In the Claude Console, confirm the workspace has a **monthly spend limit**.
- Old shared-DB backup: `~/equitrack-db-backups/`. Keep or delete.

## What changes for day-to-day work
- **All coding happens on your laptop**, including with Claude Code or VS Code. The server only receives built files. That includes the `*_STEPS.md` guides: apply them on the laptop.
- **After any action on the server,** check the next Server Health Report (every 30 minutes, 8 AM–6 PM). If it shows a problem, stop and tell the admin.
- The PM2/Docker staging sections of `README.md`, `STAGING_PM2.md` and the email guide are now out of date. This file is the current setup.
