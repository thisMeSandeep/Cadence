import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateInvitationInput, WorkspaceRole } from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

export type Member = {
  userId: string
  role: WorkspaceRole
  name: string
  email: string
  image: string | null
  joinedAt: string
}

export type Invitation = {
  id: string
  email: string
  role: WorkspaceRole
  status: string
  expiresAt: string
}

export const membersQueryOptions = (workspaceId: string) =>
  queryOptions({
    queryKey: qk.workspace(workspaceId).members,
    queryFn: () => apiFetch<Member[]>(`/workspaces/${workspaceId}/members`),
  })

export function useWorkspaceMembers(workspaceId: string) {
  return useQuery(membersQueryOptions(workspaceId))
}

// Pending invitations are admin-only on the API, so callers pass enabled: isAdmin.
export function usePendingInvitations(workspaceId: string, enabled: boolean) {
  return useQuery({
    queryKey: qk.workspace(workspaceId).invitations,
    queryFn: () => apiFetch<Invitation[]>(`/workspaces/${workspaceId}/invitations`),
    enabled,
  })
}

export function useInviteMember(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateInvitationInput) =>
      apiFetch<Invitation>(`/workspaces/${workspaceId}/invitations`, {
        method: 'POST',
        body: input,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.workspace(workspaceId).invitations }),
  })
}

export function useRevokeInvitation(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (invitationId: string) =>
      apiFetch<void>(`/workspaces/${workspaceId}/invitations/${invitationId}`, {
        method: 'DELETE',
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.workspace(workspaceId).invitations }),
  })
}

export function useUpdateMemberRole(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: WorkspaceRole }) =>
      apiFetch<Member>(`/workspaces/${workspaceId}/members/${userId}`, {
        method: 'PATCH',
        body: { role },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.workspace(workspaceId).members }),
  })
}

export function useRemoveMember(workspaceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) =>
      apiFetch<void>(`/workspaces/${workspaceId}/members/${userId}`, { method: 'DELETE' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.workspace(workspaceId).members }),
  })
}
