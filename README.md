# Kanban Webservice

A simple, self-hosted kanban board: 5 columns (Todo, Blocked, Ready, In Progress, Done),
drag-and-drop, inline editing, and a "why is this blocked" note per card. No login required —
open it and start adding tasks. Built with FastAPI, SvelteKit + Tailwind, and MySQL, all wired
together with Docker Compose.

## Quick start

```bash
git clone https://github.com/soccerlover29/Kanban-Webservice.git
cd Kanban-Webservice
./start.sh
```

That's it. `start.sh` finds a free host port for each service (starting at the defaults below
and incrementing until one is open), builds everything, starts it, and prints the URLs it
landed on before attaching to the logs.

If you'd rather run Compose directly (e.g. in CI), that still works, just without the
automatic port fallback — ports come from `.env` (defaults: 3000/8000/3306/9000/9001):

```bash
cp .env.example .env
docker compose up --build
```

- Frontend (the board): http://localhost:3000
- Backend + Swagger docs: http://localhost:8000/docs

## What's here

- `backend/` — FastAPI app: a `/health` endpoint and the `/tasks` CRUD API backing the board,
  on SQLAlchemy + MySQL. Runs with `--reload` in the container, source bind-mounted, so code
  edits take effect immediately.
- `frontend/` — SvelteKit + Vite + Tailwind board UI: 5 status columns, native HTML5
  drag-and-drop, inline title editing, a blocked-reason field. Runs `vite dev` in the
  container, also hot-reloading.
- `docker-compose.yml` — brings up `mysql`, `minio`, `backend`, `frontend` together. (MinIO
  ships as part of the base stack this was built on but isn't used by the board itself yet —
  safe to ignore, or remove if you don't plan to add file attachments.)

## Before deploying to production!!!!!

**This is configured for local development only.** Both containers currently run dev servers
(`uvicorn --reload`, `vite dev`) with source directories bind-mounted for hot reload — this is
not how you want to run things in production. Before deploying:

- **Frontend:** switch from `vite dev` to a static production build. Run `npm run build`
  and serve the output (`frontend/build/`) from something like Nginx, or switch
  `svelte.config.js` to `@sveltejs/adapter-node` (already in `package.json`'s
  devDependencies) and run the built Node server instead of the Vite dev server.
- **Backend:** drop `--reload` from the `uvicorn` command, and run it behind a proper ASGI
  server setup (e.g. multiple `uvicorn` workers behind Nginx, or `gunicorn` with the
  uvicorn worker class) instead of the single dev process.
- **Both:** stop bind-mounting the source directories in `docker-compose.yml` — the built
  image should contain the code you're shipping, not rely on the host filesystem.
- Replace the default credentials in `.env` with real secrets, and don't commit `.env`.
- There's no login/auth on this board — anyone who can reach it can see and edit every task.
  Fine for a local personal tool; add auth back before exposing it publicly.

## Ports

| Service  | Default port | Env var |
|----------|------|---------|
| Frontend | 3000 | `FRONTEND_PORT` |
| Backend  | 8000 | `BACKEND_PORT` |
| MySQL    | 3306 | `MYSQL_PORT` |
| MinIO API | 9000 | `MINIO_API_PORT` |
| MinIO console | 9001 | `MINIO_CONSOLE_PORT` |

`./start.sh` picks the next free port per service if the default is taken (e.g. 3000 ->
3001 -> 3002...) and prints the actual URLs after startup — check its output rather than
assuming the defaults above.

## Background

This is a rewrite of an earlier version of this project (which used Postgres, SQLModel, and a
React frontend) onto a simpler fixed-stack template. See `IMPROVEMENTS.md` for notes on how
that migration went and what changed. See `AGENTS.md` if you're pointing an AI agent at this
repo — it documents the intended stack so an agent doesn't drift onto other frameworks/DBs.
