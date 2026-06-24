import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

export type SubTask = {
  id: string
  taskId: string
  title: string
  isDone: boolean
  position: number
}

export function useSubTasks(projectId: string, taskId: string) {
  return useQuery({
    queryKey: qk.project(projectId).task(taskId).subtasks,
    queryFn: () => apiFetch<SubTask[]>(`/projects/${projectId}/tasks/${taskId}/subtasks`),
    enabled: Boolean(projectId && taskId),
  })
}

// Adding and deleting change the count, so they refresh the parent task lists too
// (which carry the card roll-up). The detail roll-up reads the sub-task list itself.
export function useAddSubTask(projectId: string, taskId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (title: string) =>
      apiFetch<SubTask>(`/projects/${projectId}/tasks/${taskId}/subtasks`, {
        method: 'POST',
        body: { title },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).subtasks })
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).tasks() })
    },
  })
}

// Optimistic toggle — flips the checkbox in the sub-task cache instantly, rolls
// back on error, and refreshes the lists so the card roll-up follows.
export function useToggleSubTask(projectId: string, taskId: string) {
  const queryClient = useQueryClient()
  const key = qk.project(projectId).task(taskId).subtasks
  return useMutation({
    mutationFn: ({ subTaskId, isDone }: { subTaskId: string; isDone: boolean }) =>
      apiFetch<SubTask>(`/projects/${projectId}/tasks/${taskId}/subtasks/${subTaskId}`, {
        method: 'PATCH',
        body: { isDone },
      }),
    onMutate: async ({ subTaskId, isDone }) => {
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<SubTask[]>(key)
      if (previous) {
        queryClient.setQueryData<SubTask[]>(
          key,
          previous.map((s) => (s.id === subTaskId ? { ...s, isDone } : s)),
        )
      }
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: key })
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).tasks() })
    },
  })
}

export function useDeleteSubTask(projectId: string, taskId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (subTaskId: string) =>
      apiFetch<void>(`/projects/${projectId}/tasks/${taskId}/subtasks/${subTaskId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).subtasks })
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).tasks() })
    },
  })
}
