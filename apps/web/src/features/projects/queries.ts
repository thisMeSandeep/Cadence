import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateProjectInput } from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'
import { useWorkspaces } from '../workspaces/queries'

export type Project = {
  id: string
  workspaceId: string
  name: string
  key: string
  description: string | null
  icon: string | null
  createdAt: string
}

export const projectsQueryOptions = (workspaceId: string) =>
  queryOptions({
    queryKey: qk.workspace(workspaceId).projects,
    queryFn: () => apiFetch<Project[]>(`/workspaces/${workspaceId}/projects`),
  })

export function useProjects(workspaceId: string) {
  return useQuery({ ...projectsQueryOptions(workspaceId), enabled: Boolean(workspaceId) })
}

// Resolves the workspace (by slug) and project (by key) from the cached lists,
// since the API addresses projects by id, not key. Returns ids the detail
// queries need plus the user's workspace role.
export function useResolvedProject(workspaceSlug: string, projectKey: string) {
  const { data: workspaces, isPending: wsPending } = useWorkspaces()
  const workspace = workspaces?.find((w) => w.slug === workspaceSlug)
  const projects = useProjects(workspace?.id ?? '')
  const project = projects.data?.find((p) => p.key === projectKey)
  return {
    workspace,
    project,
    isPending: wsPending || projects.isPending,
  }
}

export function useCreateProject(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateProjectInput) =>
      apiFetch<Project>(`/workspaces/${workspaceId}/projects`, { method: 'POST', body: input }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.workspace(workspaceId).projects }),
  })
}
