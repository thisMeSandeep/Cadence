import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  CreateTaskInput,
  Priority,
  TaskFilter,
  TaskSize,
  TaskStatus,
  UpdateTaskInput,
} from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk, isTaskListKey } from '../../lib/query-keys'

export type Task = {
  id: string
  projectId: string
  sprintId: string | null
  assigneeId: string | null
  reporterId: string | null
  title: string
  description: string | null
  status: TaskStatus
  priority: Priority
  size: TaskSize | null
  dueDate: string | null
  isBlocked: boolean
  blockerNote: string | null
  createdAt: string
  updatedAt: string
  // Sub-task roll-up, supplied by the list endpoints (not the detail endpoint).
  subTaskTotal?: number
  subTaskDone?: number
}

function queryString(filters?: TaskFilter) {
  if (!filters) return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value != null && value !== '') params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export const tasksQueryOptions = (projectId: string, filters?: TaskFilter) =>
  queryOptions({
    queryKey: qk.project(projectId).tasks(filters),
    queryFn: () => apiFetch<Task[]>(`/projects/${projectId}/tasks${queryString(filters)}`),
    enabled: Boolean(projectId),
  })

export function useTasks(projectId: string, filters?: TaskFilter) {
  return useQuery(tasksQueryOptions(projectId, filters))
}

export function useTask(projectId: string, taskId: string) {
  return useQuery({
    queryKey: qk.project(projectId).task(taskId).detail,
    queryFn: () => apiFetch<Task>(`/projects/${projectId}/tasks/${taskId}`),
    enabled: Boolean(projectId && taskId),
  })
}

export function useCreateTask(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateTaskInput) =>
      apiFetch<Task>(`/projects/${projectId}/tasks`, { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.project(projectId).tasks() }),
  })
}

// Optimistic per-field update (F5): patches the task in its detail cache and in
// every cached list by id, rolls back on error, invalidates on settle. The patch
// is a merge, so it's idempotent and an SSE echo reconciles cleanly.
export function useUpdateTask(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ taskId, patch }: { taskId: string; patch: UpdateTaskInput }) =>
      apiFetch<Task>(`/projects/${projectId}/tasks/${taskId}`, { method: 'PATCH', body: patch }),
    onMutate: async ({ taskId, patch }) => {
      const listsKey = qk.project(projectId).tasks()
      const detailKey = qk.project(projectId).task(taskId).detail
      await Promise.all([
        queryClient.cancelQueries({ queryKey: listsKey }),
        queryClient.cancelQueries({ queryKey: detailKey }),
      ])
      // Only list keys — the detail entry shares the `tasks` prefix but isn't an array.
      const lists = queryClient.getQueriesData<Task[]>({
        predicate: (q) => isTaskListKey(projectId, q.queryKey),
      })
      const detail = queryClient.getQueryData<Task>(detailKey)
      for (const [key, list] of lists) {
        if (!list) continue
        queryClient.setQueryData<Task[]>(
          key,
          list.map((t) => (t.id === taskId ? ({ ...t, ...patch } as Task) : t)),
        )
      }
      if (detail) queryClient.setQueryData<Task>(detailKey, { ...detail, ...patch } as Task)
      return { lists, detail, detailKey }
    },
    onError: (_error, _vars, context) => {
      context?.lists.forEach(([key, list]) => queryClient.setQueryData(key, list))
      if (context) queryClient.setQueryData(context.detailKey, context.detail)
    },
    onSettled: (_data, _error, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).tasks() })
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).detail })
      // Field changes are recorded as activity; refresh the feed if it's open.
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).activity })
      // Status/size/assignee feed the sprint insight surfaces; keep them fresh.
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).sprints })
    },
  })
}

export function useDeleteTask(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (taskId: string) =>
      apiFetch<void>(`/projects/${projectId}/tasks/${taskId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.project(projectId).tasks() }),
  })
}
