import type { QueryClient } from "@tanstack/react-query"
import { qk, isTaskListKey } from "./query-keys"
import type { Task } from "../features/tasks/hooks"
import type { Notification } from "../features/notifications/queries"

// A `board` event from the server SSE stream: a task changed and everyone who can
// see the project is told. Mirrors apps/api/src/realtime/publish.ts, where a field
// PATCH (incl. a board status move) is "updated" and a sprint move is "moved".
export type BoardAction = "created" | "updated" | "moved" | "deleted"
export type BoardEvent = { action: BoardAction; task: Task }

// Apply a board event to the Query cache so the board/list update live without a
// manual refresh (F4). Every patch is by task id and idempotent, so an event that
// echoes our own optimistic change (Step 17) reconciles to the same state rather
// than duplicating a card.
export function applyBoardEvent(queryClient: QueryClient, { action, task }: BoardEvent) {
  const { id, projectId } = task
  const listsKey = qk.project(projectId).tasks()
  const detailKey = qk.project(projectId).task(id).detail

  if (action === "deleted") {
    patchLists(queryClient, projectId, (list) => list.filter((t) => t.id !== id))
    queryClient.removeQueries({ queryKey: detailKey })
  } else if (action === "created") {
    // We can't tell which filtered variants a new task belongs to, so let the
    // affected lists refetch with the server's own filtering.
    queryClient.invalidateQueries({ queryKey: listsKey })
  } else {
    // updated / moved: patch the task by id for an instant in-place change (status
    // moves, edits), then invalidate so filtered lists (assignee, priority, sprint)
    // reconcile membership — the same optimistic-then-settle pattern the mutations
    // use. A merge keeps list-only fields like the sub-task roll-up.
    if (queryClient.getQueryData(detailKey)) {
      queryClient.setQueryData<Task>(detailKey, (prev) => (prev ? { ...prev, ...task } : prev))
    }
    patchLists(queryClient, projectId, (list) =>
      list.map((t) => (t.id === id ? { ...t, ...task } : t)),
    )
    queryClient.invalidateQueries({ queryKey: listsKey })
  }

  // My Tasks and the sprint insight surfaces are derived from tasks and may be open
  // on a recipient's screen. invalidate refetches them only if they're active.
  queryClient.invalidateQueries({ queryKey: qk.myTasks })
  queryClient.invalidateQueries({ queryKey: qk.project(projectId).sprints })
}

// Apply a `notification` event: prepend it to the cached list so the bell count
// bumps live (F4). Idempotent by id; if the list isn't loaded yet, invalidate so
// the bell fetches it on next render.
export function applyNotificationEvent(queryClient: QueryClient, notification: Notification) {
  const current = queryClient.getQueryData<Notification[]>(qk.notifications)
  if (!current) {
    queryClient.invalidateQueries({ queryKey: qk.notifications })
    return
  }
  if (current.some((n) => n.id === notification.id)) return
  queryClient.setQueryData<Notification[]>(qk.notifications, [notification, ...current])
}

// Run `fn` over every cached variant of a task-list key (there's one per filter
// combo). Scoped to list keys only — the task detail entry shares the `tasks`
// prefix but holds a single Task, not an array.
function patchLists(
  queryClient: QueryClient,
  projectId: string,
  fn: (list: Task[]) => Task[],
) {
  for (const [key, list] of queryClient.getQueriesData<Task[]>({
    predicate: (q) => isTaskListKey(projectId, q.queryKey),
  })) {
    if (list) queryClient.setQueryData<Task[]>(key, fn(list))
  }
}
