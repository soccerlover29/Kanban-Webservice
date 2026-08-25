import { createFileRoute } from "@tanstack/react-router"
import { KanbanPage } from "../kanban"

export const Route = createFileRoute("/_layout/")({
  component: KanbanPage,
  head: () => ({
    meta: [
      {
        title: "Kanban - FastAPI Template",
      },
    ],
  }),
})
