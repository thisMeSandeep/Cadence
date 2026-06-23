import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'
import type { Task } from '../tasks/hooks'

// A task plus the project + workspace context the /me/tasks endpoint joins in.
export type MyTask = Task & {
  projectKey: string
  projectName: string
  workspaceSlug: string
}

export function useMyTasks() {
  return useQuery({
    queryKey: qk.myTasks,
    queryFn: () => apiFetch<MyTask[]>('/me/tasks'),
  })
}
