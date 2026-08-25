# Agent Guardrails

This repository is a kanban board app built on a fixed-stack webservice template. When
extending it, **do not introduce alternative providers or frameworks** for the roles already
filled below — extend what's here instead of replacing it.

## Fixed stack (do not swap)

| Role              | Provider                        | Lives in       |
|-------------------|----------------------------------|-----------------|
| Backend API       | FastAPI (Python)                 | `backend/`      |
| Frontend          | SvelteKit (Vite) + Tailwind CSS  | `frontend/`     |
| Relational DB     | MySQL 8                          | `docker-compose.yml` (`mysql` service) |
| Object storage    | MinIO (S3-compatible)            | `docker-compose.yml` (`minio` service) |
| Orchestration     | Docker Compose                   | `docker-compose.yml` |

Concretely, this means:
- No swapping FastAPI for Flask/Django/Express, no swapping SvelteKit for React/Next/Vue.
- No swapping MySQL for Postgres/SQLite/Mongo, no swapping MinIO for S3/GCS/local disk.
- No adding a second framework to solve something the existing one already does.
- New backend dependencies go in `backend/requirements.txt`; new frontend dependencies go in
  `frontend/package.json`. Don't reach for a different package manager or runtime.
- Config/secrets go through environment variables (see `.env.example`), not hardcoded values.

## Where things go

- Backend routes: add a router module under `backend/app/routers/` and include it in
  `backend/app/main.py`, following the pattern in `health.py`.
- Backend DB access: use the SQLAlchemy `engine`/`get_db` in `backend/app/db.py`.
- Backend object storage: use `minio_client` in `backend/app/storage.py`.
- Backend settings: add fields to `backend/app/core/config.py` (`Settings`), not scattered
  `os.environ` calls.
- Frontend pages: add routes under `frontend/src/routes/` per SvelteKit conventions.
- Frontend styling: use Tailwind utility classes; avoid pulling in a second CSS framework.

## Ports (default; auto-assigned by start.sh if taken)

- Frontend: `3000` (`FRONTEND_PORT`)
- Backend: `8000` (`BACKEND_PORT`, Swagger docs at `/docs`)
- MySQL: `3306` (`MYSQL_PORT`)
- MinIO API: `9000` (`MINIO_API_PORT`), MinIO console: `9001` (`MINIO_CONSOLE_PORT`)

`./start.sh` scans for the next free host port per service and writes the chosen values into
`.env`; don't hardcode the defaults above elsewhere (e.g. in frontend fetch calls) — read
`VITE_API_BASE_URL` for the backend URL instead.

## Running the stack

`./start.sh` from the repo root must always be sufficient to bring up all four services and
report where each one landed. Don't add steps that require manual intervention beyond that
(it copies `.env.example` to `.env` itself if `.env` doesn't exist yet).
