import { queryOptions, useQuery } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

export type Workspace = {
  id: string
  name: string
  slug: string
  role: string
}

export const workspacesQueryOptions = queryOptions({
  queryKey: qk.workspaces,
  queryFn: () => apiFetch<Workspace[]>('/workspaces'),
})

// The workspaces the current user belongs to (with their role in each).
export function useWorkspaces() {
  return useQuery(workspacesQueryOptions)
}
