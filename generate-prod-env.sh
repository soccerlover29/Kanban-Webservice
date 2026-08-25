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

MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=$(random_secret)
MINIO_BUCKET=app-bucket
EOF

echo "Wrote .env with freshly generated secrets."
