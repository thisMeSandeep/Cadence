import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ProjectRole, UpdateProjectInput } from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'
import { useSession } from '../../hooks/use-session'
import { type Project, useResolvedProject } from './queries'

export type ProjectMember = {
  userId: string
  role: ProjectRole
  name: string
  email: string
  image: string | null
  joinedAt: string
}

export function useProjectMembers(projectId: string) {
  return useQuery({
    queryKey: qk.project(projectId).members,
    queryFn: () => apiFetch<ProjectMember[]>(`/projects/${projectId}/members`),
    enabled: Boolean(projectId),
  })
}

// Resolves the project plus whether the current user may manage it: a workspace
// admin can manage any project without explicit membership (D1), otherwise the
// user must be the project's lead.
export function useProjectManage(workspaceSlug: string, projectKey: string) {
  const { workspace, project, isPending } = useResolvedProject(workspaceSlug, projectKey)
  const { data: session } = useSession()
  const { data: members, isPending: membersPending } = useProjectMembers(project?.id ?? '')
  const myRole = members?.find((m) => m.userId === session?.user.id)?.role
  const canManage = workspace?.role === 'admin' || myRole === 'lead'
  return { workspace, project, canManage, isPending: isPending || membersPending }
}

export function useAddProjectMember(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { userId: string; role: ProjectRole }) =>
      apiFetch<ProjectMember>(`/projects/${projectId}/members`, { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.project(projectId).members }),
  })
}

export function useUpdateProjectMemberRole(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: ProjectRole }) =>
      apiFetch<ProjectMember>(`/projects/${projectId}/members/${userId}`, {
        method: 'PATCH',
        body: { role },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.project(projectId).members }),
  })
}

export function useRemoveProjectMember(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) =>
      apiFetch<void>(`/projects/${projectId}/members/${userId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.project(projectId).members }),
  })
}

export function useUpdateProject(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: UpdateProjectInput) =>
      apiFetch<Project>(`/projects/${projectId}`, { method: 'PATCH', body: patch }),
    // The project list lives under the workspace key; refresh it after a rename.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.workspace(workspaceId).projects }),
  })
}

export function useDeleteProject(workspaceId: string, projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch<void>(`/projects/${projectId}`, { method: 'DELETE' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.workspace(workspaceId).projects }),
  })
}
