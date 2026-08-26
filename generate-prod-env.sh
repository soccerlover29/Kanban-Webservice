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

read -rp "This server's domain name (for the HTTPS certificate): " SITE_ADDRESS
if [ -z "$SITE_ADDRESS" ]; then
  echo "A domain name is required — Caddy needs a real hostname to get a trusted certificate for." >&2
  exit 1
fi

# Caddy's automatic HTTPS can't get a trusted certificate for a bare IP (and
# most browsers don't even send SNI for one, so the handshake would just
# fail). If that's what was entered, offer the free sslip.io service instead:
# it's a real DNS hostname that resolves straight to that IP, so it works.
if [[ "$SITE_ADDRESS" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  SUGGESTED="${SITE_ADDRESS//./-}.sslip.io"
  read -rp "That's a bare IP, which won't get a trusted certificate. Use ${SUGGESTED} instead (free, no signup)? [Y/n] " USE_SSLIP
  if [[ ! "$USE_SSLIP" =~ ^[Nn] ]]; then
    SITE_ADDRESS="$SUGGESTED"
  fi
fi

cat >.env <<EOF
SITE_ADDRESS=${SITE_ADDRESS}

MYSQL_ROOT_PASSWORD=$(random_secret)
MYSQL_DATABASE=appdb
MYSQL_USER=appuser
MYSQL_PASSWORD=$(random_secret)
EOF

echo "Wrote .env — this will be served at https://${SITE_ADDRESS}/"
