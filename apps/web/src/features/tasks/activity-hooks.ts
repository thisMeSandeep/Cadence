import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

// One entry from a task's activity feed. `data` shape depends on `type` (see the
// phrasing in activity.tsx); the backend writes ids, the UI resolves names.
export type Activity = {
  id: string
  taskId: string
  actorId: string | null
  type: string
  data: Record<string, unknown> | null
  createdAt: string
}

export function useActivity(projectId: string, taskId: string) {
  return useQuery({
    queryKey: qk.project(projectId).task(taskId).activity,
    queryFn: () => apiFetch<Activity[]>(`/projects/${projectId}/tasks/${taskId}/activity`),
    enabled: Boolean(projectId && taskId),
  })
}
