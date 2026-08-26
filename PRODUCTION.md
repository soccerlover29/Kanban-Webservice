# Deploying to production

This branch (`production`) is a hardened version of the app meant to run on a real server:
no dev servers, no live-reload bind mounts, no exposed database ports, and HTTPS via
[Caddy](https://caddyserver.com/) in front of everything. MinIO is dropped from
`docker-compose.prod.yml` entirely — the app doesn't use it, so it's pure wasted memory in
production. (If you're deploying on a memory-constrained box — e.g. Oracle's 1GB Always Free
`VM.Standard.E2.1.Micro` shape — also add a couple GB of swap first; MySQL plus a Node/Python
build can spike well past 1GB during startup even though steady-state usage is much lower.)

**Current setup: no login.** This deploys the app exactly as it is today — no authentication,
reachable by anyone who has the URL. That's a deliberate choice, not an oversight — revisit it
if the URL might ever become guessable/discoverable and that matters to you.

**On HTTPS and getting a real, trusted certificate for free — even with no domain you own:**
Caddy's automatic HTTPS gets you a real Let's Encrypt certificate (no browser warnings) for
whatever hostname you give it in `SITE_ADDRESS` — but it has to be a real hostname, not a bare
IP address. This isn't a Caddy limitation to work around; it's fundamental to how HTTPS works:
most browsers don't send the hostname (SNI) at all when connecting to a bare IP, so there's
nothing for any TLS server to match a certificate against, trusted or not.

If you don't own a domain, use **[sslip.io](https://sslip.io)** — a free public DNS service,
no signup — which turns your server's IP into a real hostname that resolves straight back to
it: `1.2.3.4` becomes `1-2-3-4.sslip.io`. `generate-prod-env.sh` detects a bare IP and offers
to do this conversion for you automatically. Once you have any real hostname — sslip.io or a
domain you bought — everything just works with zero warnings, and it's the same either way.

## Why Oracle Cloud's Always Free tier works well here

Oracle's Always Free tier includes an Ampere A1 (ARM) allowance: up to **4 OCPUs and 24GB
RAM**, free forever (not a trial). This whole stack currently uses under 1GB RAM combined, so
there's a large amount of headroom. Two things worth knowing:

- The Ampere instances are **ARM64**, not x86. Every image this stack uses (`python:3.12-slim`,
  `node:22-alpine`, `mysql:8.4`, `minio/minio`, `caddy:2-alpine`) publishes ARM64 builds, so
  this works without changes — just know you're not on x86 there.
- Oracle's firewall is locked down by default in **two separate places**: the cloud console's
  "security list" for the VM's subnet, and the VM's own `iptables`/`firewalld`. You have to
  open ports there yourself, or nothing gets through even though the app is running fine.

## One-time server setup

1. Create an Ampere A1 instance (Oracle Cloud console → Compute → Instances → Create).
   Ubuntu is the simplest choice if you're not picky about the OS.
2. In the console, open your instance's subnet's **security list** and add ingress rules for
   TCP ports **80** and **443** from `0.0.0.0/0`.
3. SSH into the instance and open the same ports in the VM's own firewall:
   ```bash
   sudo iptables -I INPUT -p tcp --dport 80 -j ACCEPT
   sudo iptables -I INPUT -p tcp --dport 443 -j ACCEPT
   sudo netfilter-persistent save   # or your distro's equivalent, so this survives a reboot
   ```
4. Install Docker Engine + the Compose plugin (this is a normal Linux server, not your Mac —
   no Docker Desktop, no Colima needed here, just Docker itself):
   ```bash
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker $USER    # log out and back in after this
   ```

## Deploy

```bash
git clone -b production https://github.com/soccerlover29/Kanban-Webservice.git
cd Kanban-Webservice
./generate-prod-env.sh          # writes .env with real random secrets — run this once
docker compose -f docker-compose.prod.yml up -d --build
```

Visit `https://<the hostname you gave generate-prod-env.sh>/` — a real, trusted certificate,
no warnings.

## Redeploying after a code change

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

`generate-prod-env.sh` refuses to run again once `.env` exists, so your real secrets aren't
at risk of being overwritten by a redeploy.

## What's actually different from the dev setup (`docker-compose.yml`)

- Frontend is a real production build (`npm run build`, served by SvelteKit's Node adapter)
  instead of `vite dev`. Backend runs `uvicorn` without `--reload`. Neither container has the
  source bind-mounted — what's in the image is what runs.
- MySQL and MinIO no longer publish ports to the host at all; only containers on the internal
  Docker network can reach them. Only Caddy (80/443) is exposed publicly.
- Caddy terminates HTTPS and reverse-proxies `/api/*` to the backend and everything else to
  the frontend, so the browser only ever talks to one origin — no CORS needed in production.
- Secrets come from `generate-prod-env.sh`, not the `changeme` placeholders in
  `.env.example` (those are fine for local dev, not for a public server).

## If the server genuinely has no internet-reachable hostname (private/internal network only)

sslip.io only works if the server can actually be reached over the internet — for a private
network where that's not true, there's no way around a self-signed certificate, since no
public CA can verify a name that doesn't resolve publicly. In that case, generate one manually
with the IP baked in as a Subject Alternative Name, and give it to Caddy as a static file
instead of relying on automatic HTTPS:

```bash
mkdir -p certs
openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
  -keyout certs/key.pem -out certs/cert.pem \
  -subj "/CN=<your-ip>" -addext "subjectAltName=IP:<your-ip>"
```

Then replace the Caddyfile's `{$SITE_ADDRESS} { ... }` block with:

```
:443 {
	tls /certs/cert.pem /certs/key.pem
	handle_path /api/* {
		reverse_proxy backend:8000
	}
	handle {
		reverse_proxy frontend:3000
	}
}
:80 {
	redir https://{host}{uri} permanent
}
```

and add `- ./certs:/certs:ro` to the `caddy` service's volumes in `docker-compose.prod.yml`.
This still gets you HTTPS (encrypted), just not a *trusted* certificate — every visitor's
browser will show a warning, and there's no way to remove that without a publicly-verifiable
hostname.

## What this does *not* fix — decide these before you rely on it

- **There is still no login.** Anyone with the URL can see and edit every task. That was a
  deliberate choice for this deployment (see top of this file) — revisit it if the URL might
  ever become guessable/discoverable and that matters to you.
- **No backups.** Task data lives in the `mysql_data` Docker volume on this one server. If the
  volume is lost, the data is lost. Fine for a personal tool, not fine if this ever holds
  anything you can't afford to lose.
- **No monitoring/alerting.** If a container crashes, `restart: unless-stopped` will bring it
  back, but nothing tells you it happened.
