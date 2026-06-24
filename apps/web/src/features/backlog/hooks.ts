import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'
import type { Task } from '../tasks/hooks'

// Tasks not committed to any sprint.
export function useBacklog(projectId: string) {
  return useQuery({
    queryKey: qk.project(projectId).backlog,
    queryFn: () => apiFetch<Task[]>(`/projects/${projectId}/tasks/backlog`),
    enabled: Boolean(projectId),
  })
}

export function useSprintTasks(projectId: string, sprintId: string) {
  return useQuery({
    queryKey: qk.project(projectId).sprintTasks(sprintId),
    queryFn: () => apiFetch<Task[]>(`/projects/${projectId}/sprints/${sprintId}/tasks`),
    enabled: Boolean(projectId && sprintId),
  })
}

// Move a task into a sprint, or back to the backlog (sprintId: null).
export function useMoveTaskToSprint(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ taskId, sprintId }: { taskId: string; sprintId: string | null }) =>
      apiFetch<Task>(`/projects/${projectId}/tasks/${taskId}/sprint`, {
        method: 'PUT',
        body: { sprintId },
      }),
    onSuccess: (_data, { taskId }) => {
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).backlog })
      // Covers every sprint's task list + detail (the move changes both sides).
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).sprints })
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).tasks() })
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).detail })
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).activity })
    },
  })
}
