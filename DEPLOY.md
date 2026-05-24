# GharSetu — Deployment Reference

## Server

| Field    | Value                  |
|----------|------------------------|
| IP       | 207.180.255.224        |
| Provider | Contabo VPS            |
| User     | root                   |
| SSH Pass | m9bbmspyUrrP3J1XkNG3h  |
| SSH Port | 22                     |

> If login fails, the host key may have changed (server reinstall resets it).
> Get the new fingerprint from the error message and use `-hostkey "SHA256:..."`.
> Current fingerprint: `SHA256:HFA7PvR9VqYjsFelZgqkHxQ25hfgB43J1THFHv/n7FY`

## Server Layout

```
/root/gharsetu/
├── .next/          ← built app (uploaded from local)
├── public/         ← static assets
├── node_modules/   ← installed once on server, never re-uploaded
├── package.json
├── next.config.mjs
└── deploy.tar.gz   ← upload target (overwritten each deploy)
```

App runs on **port 3001** internally.
Nginx proxies `http://207.180.255.224/gharsetu` → `localhost:3001/gharsetu`.

## PM2 Process

| Field   | Value    |
|---------|----------|
| Name    | gharsetu |
| ID      | 27       |
| Port    | 3001     |
| Mode    | fork     |

## Environment Variables (passed at start, baked into build)

```
MONGODB_URI=mongodb://localhost:27017/gharsetu
NEXTAUTH_SECRET=gharsetu-production-secret-x7K9mQ2vP4wE8nL6jR3tY5uA0cF1hD
NEXTAUTH_URL=http://207.180.255.224          ← root URL, no /gharsetu suffix (NextAuth v5 + basePath)
AUTH_SECRET=gharsetu-production-secret-x7K9mQ2vP4wE8nL6jR3tY5uA0cF1hD
NEXT_PUBLIC_BASE_PATH=/gharsetu
NEXT_PUBLIC_SITE_URL=http://207.180.255.224/gharsetu
BASE_PATH=/gharsetu
AUTH_TRUST_HOST=true
```

Stored in `.env.production.local` locally — Next.js reads it automatically at build time.

---

## Full Deploy Procedure (run from GharSetu project root on Windows)

### Step 1 — Build
```bash
MSYS_NO_PATHCONV=1 BASE_PATH=/gharsetu NEXT_PUBLIC_BASE_PATH=/gharsetu npx next build
```
> `MSYS_NO_PATHCONV=1` prevents Git Bash from converting `/gharsetu` to a Windows path.
> `.env.production.local` is loaded automatically by Next.js.

### Step 2 — Archive
```bash
tar -czf deploy.tar.gz .next public next.config.mjs package.json
```

### Step 3 — Upload
```bash
pscp -batch -pw "m9bbmspyUrrP3J1XkNG3h" \
  -hostkey "SHA256:HFA7PvR9VqYjsFelZgqkHxQ25hfgB43J1THFHv/n7FY" \
  deploy.tar.gz root@207.180.255.224:/root/gharsetu/deploy.tar.gz
```

### Step 4 — Extract & Restart on Server
```bash
plink -batch -pw "m9bbmspyUrrP3J1XkNG3h" \
  -hostkey "SHA256:HFA7PvR9VqYjsFelZgqkHxQ25hfgB43J1THFHv/n7FY" \
  root@207.180.255.224 \
  "cd /root/gharsetu && tar -xzf deploy.tar.gz && pm2 restart gharsetu && pm2 status"
```

### Step 5 — Verify
```bash
plink -batch -pw "m9bbmspyUrrP3J1XkNG3h" \
  -hostkey "SHA256:HFA7PvR9VqYjsFelZgqkHxQ25hfgB43J1THFHv/n7FY" \
  root@207.180.255.224 \
  "curl -s -o /dev/null -w '%{http_code}' http://localhost:3001/gharsetu"
# Should print: 200
```

Site is live at: **http://207.180.255.224/gharsetu**

---

## First-Time Setup (if server is fresh / reinstalled)

```bash
# On server via plink:
apt update && apt install -y nginx curl

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs

# Install PM2
npm install -g pm2

# Create app directory
mkdir -p /root/gharsetu

# Upload archive (Step 3 above), then extract
cd /root/gharsetu && tar -xzf deploy.tar.gz

# Install dependencies (only needed on first setup or after package.json changes)
npm install --production

# Start PM2 with all env vars
MONGODB_URI=mongodb://localhost:27017/gharsetu \
NEXTAUTH_SECRET=gharsetu-production-secret-x7K9mQ2vP4wE8nL6jR3tY5uA0cF1hD \
NEXTAUTH_URL=http://207.180.255.224 \
AUTH_SECRET=gharsetu-production-secret-x7K9mQ2vP4wE8nL6jR3tY5uA0cF1hD \
NEXT_PUBLIC_BASE_PATH=/gharsetu \
BASE_PATH=/gharsetu \
AUTH_TRUST_HOST=true \
pm2 start npm --name gharsetu -- start -- -p 3001

pm2 save
pm2 startup
```

### Nginx Config (`/etc/nginx/sites-available/gharsetu`)
```nginx
server {
    listen 80;
    server_name 207.180.255.224;

    location /gharsetu {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # NextAuth v5 generates large JWT cookies split across multiple Set-Cookie headers
        proxy_buffer_size 128k;
        proxy_buffers 4 256k;
        proxy_busy_buffers_size 256k;
        proxy_read_timeout 60s;
    }
}
```
```bash
ln -s /etc/nginx/sites-available/gharsetu /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

---

## Useful Commands (run via plink)

```bash
# Check app status
pm2 status

# View live logs
pm2 logs gharsetu --lines 50

# Restart app
pm2 restart gharsetu

# Check nginx
systemctl status nginx

# Check MongoDB
systemctl status mongod
```

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| SSH "Access denied" | Password changed — check Contabo panel or reinstall email |
| SSH "host key mismatch" | Server reinstalled — copy new fingerprint from error, use `-hostkey "SHA256:..."` |
| 502 Bad Gateway | App crashed — `pm2 logs gharsetu` to diagnose, `pm2 restart gharsetu` |
| Categories/listings not loading | `NEXT_PUBLIC_BASE_PATH` not baked in — rebuild with `MSYS_NO_PATHCONV=1` |
| Auth "Bad request" / CSRF error | `NEXTAUTH_URL` must be root URL (`http://207.180.255.224`), not with `/gharsetu` |
| Blank page / JS errors | Wrong `basePath` — ensure `BASE_PATH=/gharsetu` at build time |
