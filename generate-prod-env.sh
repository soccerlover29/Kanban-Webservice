#!/usr/bin/env bash
# Generates a .env with real random secrets for production use. Run this once
# on the server before the first `docker compose -f docker-compose.prod.yml up`.
# Refuses to overwrite an existing .env so you don't accidentally wipe real
# credentials on a redeploy.
set -euo pipefail
cd "$(dirname "$0")"

if [ -f .env ]; then
  echo ".env already exists — not overwriting it. Delete it first if you really want to regenerate." >&2
  exit 1
fi

random_secret() {
  openssl rand -hex 24
}

read -rp "This server's public IP address or domain name (for the HTTPS certificate): " SITE_ADDRESS
if [ -z "$SITE_ADDRESS" ]; then
  echo "A site address is required — Caddy needs it to know what to issue a certificate for." >&2
  exit 1
fi

cat >.env <<EOF
SITE_ADDRESS=${SITE_ADDRESS}

MYSQL_ROOT_PASSWORD=$(random_secret)
MYSQL_DATABASE=appdb
MYSQL_USER=appuser
MYSQL_PASSWORD=$(random_secret)
EOF

echo "Wrote .env with freshly generated secrets."

# Self-signed cert with SITE_ADDRESS baked in as a Subject Alternative Name.
# Given directly to Caddy as a static file (see Caddyfile) rather than relying
# on Caddy's SNI-based automatic HTTPS, which doesn't work for a bare IP —
# most TLS clients don't send SNI when connecting to an IP literal.
mkdir -p certs
if [[ "$SITE_ADDRESS" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  SAN="IP:${SITE_ADDRESS}"
else
  SAN="DNS:${SITE_ADDRESS}"
fi
openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
  -keyout certs/key.pem -out certs/cert.pem \
  -subj "/CN=${SITE_ADDRESS}" -addext "subjectAltName=${SAN}"

echo "Wrote a self-signed certificate for ${SITE_ADDRESS} to certs/."
