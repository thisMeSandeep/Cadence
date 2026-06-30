import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { TaskStatus } from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk, isTaskListKey } from '../../lib/query-keys'
import type { Task } from '../tasks/hooks'

// Optimistic status move (F5). Patches the task by id across every cached board
// list, snapshots for rollback, and invalidates on settle. The patch is
// idempotent by id, so a later SSE echo of the same move reconciles cleanly (F4).
export function useMoveTask(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: TaskStatus }) =>
      apiFetch<Task>(`/projects/${projectId}/tasks/${taskId}`, {
        method: 'PATCH',
        body: { status },
      }),
    onMutate: async ({ taskId, status }) => {
      const tasksKey = qk.project(projectId).tasks()
      await queryClient.cancelQueries({ queryKey: tasksKey })
      // Snapshot every cached list variant (each filter combo) for rollback — only
      // list keys, never the task detail entry that shares the `tasks` prefix.
      const snapshots = queryClient.getQueriesData<Task[]>({
        predicate: (q) => isTaskListKey(projectId, q.queryKey),
      })
      for (const [key, list] of snapshots) {
        if (!list) continue
        queryClient.setQueryData<Task[]>(
          key,
          list.map((t) => (t.id === taskId ? { ...t, status } : t)),
        )
      }
      return { snapshots }
    },
    onError: (_error, _vars, context) => {
      context?.snapshots.forEach(([key, list]) => queryClient.setQueryData(key, list))
    },
    onSettled: (_data, _error, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).tasks() })
      // A status move records an activity entry; refresh the feed if it's open.
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).activity })
      // A status move shifts sprint progress; refresh the insight surfaces.
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).sprints })
    },
  })
}
