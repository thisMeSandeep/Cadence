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
import { qk } from '../../lib/query-keys'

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

export function useUpdateTask(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ taskId, patch }: { taskId: string; patch: UpdateTaskInput }) =>
      apiFetch<Task>(`/projects/${projectId}/tasks/${taskId}`, { method: 'PATCH', body: patch }),
    onSuccess: (task) => {
      // Invalidate the lists (any filter) and this task's detail.
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).tasks() })
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(task.id).detail })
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
