#!/usr/bin/env bash
# Boots the stack, picking the next free host port for any service whose
# default port is already taken (3000, 8000, 3306, 9000, 9001 -> +1, +2, ...).
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  cp .env.example .env
fi

# Ports already handed out this run, one per line. This has to be a file, not
# a shell variable: find_free_port is called as `X=$(find_free_port ...)`,
# and command substitution runs in a subshell, so a variable it sets would
# never be visible to the next call. A file is the simplest thing that's
# actually shared across those subshells.
PORTS_FILE="$(pwd)/.start.sh.chosen-ports"
: >"$PORTS_FILE"

find_free_port() {
  local port=$1
  while true; do
    if grep -qx "$port" "$PORTS_FILE"; then
      port=$((port + 1))
      continue
    fi
    if (exec 3<>"/dev/tcp/127.0.0.1/${port}") 2>/dev/null; then
      exec 3>&- 3<&-
      port=$((port + 1))
      continue
    fi
    break
  done
  echo "$port" >>"$PORTS_FILE"
  echo "$port"
}

set_env_var() {
  local key=$1 value=$2
  if grep -q "^${key}=" .env 2>/dev/null; then
    sed -i.bak "s|^${key}=.*|${key}=${value}|" .env && rm -f .env.bak
  else
    printf '%s=%s\n' "$key" "$value" >>.env
  fi
}

FRONTEND_PORT=$(find_free_port 3000)
BACKEND_PORT=$(find_free_port 8000)
MYSQL_PORT=$(find_free_port 3306)
MINIO_API_PORT=$(find_free_port 9000)
MINIO_CONSOLE_PORT=$(find_free_port 9001)

set_env_var FRONTEND_PORT "$FRONTEND_PORT"
set_env_var BACKEND_PORT "$BACKEND_PORT"
set_env_var MYSQL_PORT "$MYSQL_PORT"
set_env_var MINIO_API_PORT "$MINIO_API_PORT"
set_env_var MINIO_CONSOLE_PORT "$MINIO_CONSOLE_PORT"
set_env_var VITE_API_BASE_URL "http://localhost:${BACKEND_PORT}"

docker compose up --build -d

cat <<EOF

Stack is up:
  Frontend:      http://localhost:${FRONTEND_PORT}
  Backend docs:  http://localhost:${BACKEND_PORT}/docs
  MySQL:         localhost:${MYSQL_PORT}
  MinIO API:     http://localhost:${MINIO_API_PORT}
  MinIO console: http://localhost:${MINIO_CONSOLE_PORT}

Following logs (Ctrl+C stops watching logs; containers keep running).
Run 'docker compose down' to stop the stack.

EOF

docker compose logs -f
