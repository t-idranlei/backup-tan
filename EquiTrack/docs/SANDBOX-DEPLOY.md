# Moving EquiTrack to the sandbox (10.11.1.135)

The sandbox runs the same `docker-compose.yml` as a dev PC. Only the env file differs:
`.env.docker` on your PC, `.env.sandbox` on the sandbox.

When it's up:
- App: http://10.11.1.135:5227
- API: http://10.11.1.135:7550/api/health
- MySQL: reachable only from the sandbox itself (127.0.0.1:3309)

---

## Part A — on your PC (PowerShell)

### 1. Build a clean package

This packs only files git doesn't ignore, so these stay behind automatically:
`node_modules`, `backend/uploads` (test applicant files), `.env`, `.env.docker`,
`login.json` (holds a login token), `sample-cvs`, `test-upload.pdf`, `docker-setup.txt`, `tree.txt`.

```powershell
cd C:\Users\dtabasola\Desktop\EquiTrack
git ls-files --cached --others --exclude-standard | Out-File -Encoding ascii $env:TEMP\eq-files.txt
tar -czf $env:USERPROFILE\Desktop\equitrack-sandbox.tar.gz -T $env:TEMP\eq-files.txt
tar -tzf $env:USERPROFILE\Desktop\equitrack-sandbox.tar.gz | Select-String "\.env$|\.env\.docker|login\.json|uploads/|node_modules"
```

The last command must print nothing. If it prints a line, stop and check before sending.

### 2. Copy it to the sandbox

```powershell
scp $env:USERPROFILE\Desktop\equitrack-sandbox.tar.gz <your-user>@10.11.1.135:~/
```

(WinSCP works too.) Never copy `.env.docker` across: the sandbox gets its own secrets in step B3.

---

## Part B — on the sandbox (Linux shell)

### 1. Check Docker

```bash
docker --version && docker compose version
```

Both must print a version. Prefix the `docker` commands below with `sudo` if your user isn't in the `docker` group.

### 2. Unpack

```bash
mkdir -p ~/equitrack
tar -xzf ~/equitrack-sandbox.tar.gz -C ~/equitrack
cd ~/equitrack
mkdir -p backend/uploads
```

### 3. Create the sandbox env file with fresh secrets

```bash
cp .env.sandbox.example .env.sandbox
chmod 600 .env.sandbox
for i in 1 2 3; do sed -i "0,/CHANGE_ME/s//$(openssl rand -hex 24)/" .env.sandbox; done
grep -c CHANGE_ME .env.sandbox
```

The last line must print `0`. Each `CHANGE_ME` gets a different random value, and nobody needs to know them.

### 4. Start it

```bash
docker compose --env-file .env.sandbox up -d --build
docker compose --env-file .env.sandbox ps
```

Wait until `equitrack-db` shows `healthy` and all three containers are `Up`.

### 5. Create the tables and load the seed data

The database starts empty on a new machine.

```bash
docker compose --env-file .env.sandbox exec backend npm run db:migrate
docker compose --env-file .env.sandbox exec backend npm run db:seed
```

### 6. Open the ports (only if the sandbox has a firewall)

```bash
sudo ufw allow 5227/tcp
sudo ufw allow 7550/tcp
```

Do not open 3309 (MySQL) or 11434 (Ollama).

### 7. Check it works

```bash
curl http://10.11.1.135:7550/api/health
```

Then open http://10.11.1.135:5227 in a browser and log in with a seeded account.
Seeded users have the seed passwords (`admin123` / `Password123!`) and are forced to
change them on first login. Change every one you use.

### 8. AI CV parsing (optional)

Everything else works without it; only "Parse CV with AI" needs Ollama.

```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull llama3.2
sudo systemctl edit ollama     # add the two lines below, save
#   [Service]
#   Environment="OLLAMA_HOST=0.0.0.0"
sudo systemctl restart ollama
```

`OLLAMA_HOST=0.0.0.0` lets the backend container reach Ollama. It also makes Ollama
listen on the network, so keep port 11434 closed in the firewall (step 6).

### 9. Clean up

```bash
rm ~/equitrack-sandbox.tar.gz
```

And on your PC:

```powershell
Remove-Item $env:USERPROFILE\Desktop\equitrack-sandbox.tar.gz, $env:TEMP\eq-files.txt
```

---

## Everyday commands on the sandbox

```bash
cd ~/equitrack
docker compose --env-file .env.sandbox logs backend --tail 50   # backend errors
docker compose --env-file .env.sandbox restart backend
docker compose --env-file .env.sandbox down                     # stop (data is kept)
```

To update the code later: repeat Part A, unpack over `~/equitrack` (your `.env.sandbox`
and `backend/uploads` are not in the package, so they survive), then run
`docker compose --env-file .env.sandbox up -d --build` and `npm run db:migrate` again.

## Notes

- This runs the dev servers (nodemon and Vite), which is fine for a sandbox but not for production.
- Seed data is mock data. Don't enter real applicant data until the 201 document
  site-scope gap is fixed (see the project status report).
