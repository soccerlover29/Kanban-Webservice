# Kanban Webservice

This project is a simple, beautiful Kanban dashboard for personal task tracking.

It has five columns:
- Todo
- Blocked
- Ready
- In Progress
- Done

Each task card keeps only:
- Title
- Blocking reason (only when a task is in Blocked)

The dashboard supports:
- Drag-and-drop between columns to change status
- Inline title editing (click a title to edit)
- Task create and delete

## Quick Start

From the project root, run:

```bash
docker compose up --build -d
```

Then open:
- [http://localhost:3000](http://localhost:3000) (primary frontend URL)

Notes:
- In development, the backend does **not** serve the frontend UI to avoid duplicate URLs and confusion.
- Use port `8001` for API access only.

The API is available at:
- [http://localhost:8001/api/v1/tasks/](http://localhost:8001/api/v1/tasks/)