import { createFileRoute } from "@tanstack/react-router"
import { AlertCircle, Flower2, Loader2, MoveRight, Plus, Trash2 } from "lucide-react"
import { useEffect, useMemo, useState } from "react"

export const Route = createFileRoute("/kanban")({
  component: KanbanPage,
})

type TaskStatus = "Todo" | "Blocked" | "Ready" | "In Progress" | "Done"

type Task = {
  id: string
  title: string
  blocked_reason?: string | null
  status: TaskStatus
  order: number
}

const STATUSES: TaskStatus[] = ["Todo", "Blocked", "Ready", "In Progress", "Done"]
const COLUMN_STYLES: Record<TaskStatus, string> = {
  Todo:
    "bg-[#f7f1ea] border-[#e4d7c8] text-[#5e5146]",
  Blocked:
    "bg-[#f6ece9] border-[#e4ccc4] text-[#71564c]",
  Ready:
    "bg-[#eef3ea] border-[#d5e2cd] text-[#4f6048]",
  "In Progress":
    "bg-[#eceff6] border-[#cfd7e8] text-[#4a5872]",
  Done:
    "bg-[#f0ecef] border-[#ddd2da] text-[#5e4f58]",
}

function KanbanPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [title, setTitle] = useState("")
  const [status, setStatus] = useState<TaskStatus>("Todo")
  const [blockedReason, setBlockedReason] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState("")

  const apiBase = `${import.meta.env.VITE_API_URL}/api/v1`

  async function loadTasks() {
    setError(null)
    setLoading(true)
    try {
      const res = await fetch(`${apiBase}/tasks/`)
      if (!res.ok) throw new Error("Failed to load tasks")
      const json = await res.json()
      setTasks(json.data ?? [])
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load tasks")
    } finally {
      setLoading(false)
    }
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const payload = {
      title,
      status,
      order: 0,
      blocked_reason: status === "Blocked" ? blockedReason : null,
    }
    const res = await fetch(`${apiBase}/tasks/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      setSaving(false)
      throw new Error("Failed to create task")
    }
    setTitle("")
    setStatus("Todo")
    setBlockedReason("")
    await loadTasks()
    setSaving(false)
  }

  async function moveTask(task: Task, newStatus: TaskStatus) {
    setError(null)
    const payload =
      newStatus === "Blocked"
        ? { status: newStatus, blocked_reason: task.blocked_reason ?? "Needs blocker details" }
        : { status: newStatus, blocked_reason: null }
    const res = await fetch(`${apiBase}/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error("Failed to move task")
    await loadTasks()
  }

  async function updateBlockedReason(task: Task, reason: string) {
    setError(null)
    const res = await fetch(`${apiBase}/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blocked_reason: reason }),
    })
    if (!res.ok) throw new Error("Failed to update blocker reason")
    await loadTasks()
  }

  async function updateTitle(task: Task, newTitle: string) {
    setError(null)
    const trimmed = newTitle.trim()
    if (trimmed.length === 0) {
      // Do not allow empty title; just reset editing state
      setEditingId(null)
      return
    }
    const res = await fetch(`${apiBase}/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: trimmed }),
    })
    if (!res.ok) throw new Error("Failed to update title")
    setEditingId(null)
    setEditingTitle("")
    await loadTasks()
  }

  async function removeTask(taskId: string) {
    setError(null)
    const res = await fetch(`${apiBase}/tasks/${taskId}`, { method: "DELETE" })
    if (!res.ok) throw new Error("Failed to delete task")
    await loadTasks()
  }

  const groupedTasks = useMemo(
    () =>
      STATUSES.reduce<Record<TaskStatus, Task[]>>(
        (acc, statusKey) => {
          acc[statusKey] = tasks
            .filter((task) => task.status === statusKey)
            .sort((a, b) => a.order - b.order)
          return acc
        },
        {
          Todo: [],
          Blocked: [],
          Ready: [],
          "In Progress": [],
          Done: [],
        },
      ),
    [tasks],
  )

  useEffect(() => {
    loadTasks().catch(console.error)
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f6f2eb] via-[#f9f7f2] to-[#efece5] p-6 text-[#4b4138]">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-2xl border border-[#e3d8ca] bg-[#f8f4ee]/90 p-6 shadow-sm">
          <div className="flex items-center gap-2 text-[#7a6858]">
            <Flower2 className="h-5 w-5" />
            <p className="text-sm tracking-wide uppercase">soft focus productivity</p>
          </div>
          <h1 className="mt-2 text-3xl font-semibold">Kanban Board</h1>
          <p className="mt-1 text-sm text-[#7a6858]">
            Calm, simple planning with only what matters.
          </p>
        </div>

        <form
          onSubmit={addTask}
          className="grid gap-3 rounded-2xl border border-[#e3d8ca] bg-[#fffdf8] p-5 shadow-sm md:grid-cols-12"
        >
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Task title"
            required
            className="md:col-span-5 rounded-xl border border-[#ded2c3] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#b9a58e]"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
            className="md:col-span-3 rounded-xl border border-[#ded2c3] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#b9a58e]"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={saving}
            className="md:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#b49679] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#9f8368] disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add
          </button>
          {status === "Blocked" && (
            <input
              value={blockedReason}
              onChange={(e) => setBlockedReason(e.target.value)}
              placeholder="What is blocking this?"
              className="md:col-span-12 rounded-xl border border-[#ded2c3] bg-white px-3 py-2 text-sm outline-none transition focus:border-[#b9a58e]"
            />
          )}
        </form>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-[#e2c5b8] bg-[#f8ece8] px-3 py-2 text-sm text-[#7d5645]">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {STATUSES.map((column) => (
            <section
              key={column}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const id = e.dataTransfer.getData("text/plain")
                const moved = tasks.find((t) => t.id === id)
                if (moved) moveTask(moved, column as TaskStatus).catch(console.error)
              }}
              className={`rounded-2xl border p-4 shadow-sm ${COLUMN_STYLES[column]}`}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-wide uppercase">{column}</h2>
                <span className="rounded-full bg-white/70 px-2 py-0.5 text-xs">
                  {groupedTasks[column].length}
                </span>
              </div>

              <div className="space-y-3">
                {loading ? (
                  <div className="rounded-xl bg-white/70 p-3 text-xs">Loading...</div>
                ) : groupedTasks[column].length === 0 ? (
                  <div className="rounded-xl bg-white/70 p-3 text-xs">No tasks yet</div>
                ) : (
                  groupedTasks[column].map((task) => (
                    <article
                      key={task.id}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", task.id)
                        setDraggingId(task.id)
                      }}
                      onDragEnd={() => setDraggingId(null)}
                      className={`rounded-xl bg-white/90 p-3 shadow-sm ${
                        draggingId === task.id ? "opacity-60" : ""
                      }`}
                    >
                      {editingId === task.id ? (
                        <input
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onBlur={() => updateTitle(task, editingTitle).catch(console.error)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              ;(e.target as HTMLInputElement).blur()
                            }
                            if (e.key === "Escape") {
                              setEditingId(null)
                              setEditingTitle("")
                            }
                          }}
                          autoFocus
                          className="w-full rounded-md border border-[#e6d7c7] px-2 py-1 text-sm outline-none"
                        />
                      ) : (
                        <p
                          className="font-medium text-[#4a4038] cursor-text"
                          onClick={() => {
                            setEditingId(task.id)
                            setEditingTitle(task.title)
                          }}
                          title="Click to edit title"
                        >
                          {task.title}
                        </p>
                      )}

                      {task.status === "Blocked" && (
                        <div className="mt-2 space-y-1">
                          <label
                            htmlFor={`blocked-${task.id}`}
                            className="text-[11px] uppercase tracking-wide text-[#856457]"
                          >
                            Blocking reason
                          </label>
                          <input
                            id={`blocked-${task.id}`}
                            defaultValue={task.blocked_reason ?? ""}
                            onBlur={(e) =>
                              updateBlockedReason(task, e.target.value.trim()).catch(
                                console.error,
                              )
                            }
                            placeholder="Add blocker details"
                            className="w-full rounded-lg border border-[#e6d7c7] bg-white px-2 py-1.5 text-xs outline-none transition focus:border-[#c7a98a]"
                          />
                        </div>
                      )}

                      <div className="mt-3 flex items-center gap-2">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            moveTask(task, e.target.value as TaskStatus).catch(console.error)
                          }
                          className="min-w-0 flex-1 rounded-lg border border-[#e6d7c7] bg-white px-2 py-1.5 text-xs outline-none transition focus:border-[#c7a98a]"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => removeTask(task.id).catch(console.error)}
                          className="inline-flex items-center rounded-lg border border-[#e6d7c7] bg-white px-2 py-1.5 text-xs text-[#7f5a4b] transition hover:bg-[#f8f1eb]"
                          aria-label={`Delete task ${task.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-[#8a7765]">
          <MoveRight className="h-3.5 w-3.5" />
          Move tasks between columns using the status dropdown on each card.
        </div>
      </div>
    </div>
  )
}