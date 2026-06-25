import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateWorkspaceInput, UpdateWorkspaceInput } from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

export type Workspace = {
  id: string
  name: string
  slug: string
  description: string | null
  ownerId: string
  role: string
  createdAt: string
  updatedAt: string
}

export const workspacesQueryOptions = queryOptions({
  queryKey: qk.workspaces,
  queryFn: () => apiFetch<Workspace[]>('/workspaces'),
})

// The workspaces the current user belongs to (with their role in each).
export function useWorkspaces() {
  return useQuery(workspacesQueryOptions)
}

// Low-frequency mutation — just invalidate the list on success (no optimistic).
export function useCreateWorkspace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateWorkspaceInput) =>
      apiFetch<Workspace>('/workspaces', { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.workspaces }),
  })
}

// Rename / re-slug a workspace (admin only on the server).
export function useUpdateWorkspace(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateWorkspaceInput) =>
      apiFetch<Workspace>(`/workspaces/${workspaceId}`, { method: 'PATCH', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.workspaces }),
  })
}

export function useDeleteWorkspace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (workspaceId: string) =>
      apiFetch<void>(`/workspaces/${workspaceId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.workspaces }),
  })
}
