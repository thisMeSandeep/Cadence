import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateSprintInput, SprintStatus, UpdateSprintInput } from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

export type Sprint = {
  id: string
  projectId: string
  name: string
  goal: string | null
  startDate: string | null
  endDate: string | null
  capacity: number | null
  retroNotes: string | null
  status: SprintStatus
  createdAt: string
}

const sprintDetailKey = (projectId: string, sprintId: string) =>
  [...qk.project(projectId).sprints, sprintId] as const

export function useSprints(projectId: string) {
  return useQuery({
    queryKey: qk.project(projectId).sprints,
    queryFn: () => apiFetch<Sprint[]>(`/projects/${projectId}/sprints`),
    enabled: Boolean(projectId),
  })
}

export function useSprint(projectId: string, sprintId: string) {
  return useQuery({
    queryKey: sprintDetailKey(projectId, sprintId),
    queryFn: () => apiFetch<Sprint>(`/projects/${projectId}/sprints/${sprintId}`),
    enabled: Boolean(projectId && sprintId),
  })
}

export function useCreateSprint(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateSprintInput) =>
      apiFetch<Sprint>(`/projects/${projectId}/sprints`, { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.project(projectId).sprints }),
  })
}

export function useUpdateSprint(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ sprintId, patch }: { sprintId: string; patch: UpdateSprintInput }) =>
      apiFetch<Sprint>(`/projects/${projectId}/sprints/${sprintId}`, { method: 'PATCH', body: patch }),
    onSuccess: (_data, { sprintId }) => {
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).sprints })
      queryClient.invalidateQueries({ queryKey: sprintDetailKey(projectId, sprintId) })
    },
  })
}

export function useDeleteSprint(projectId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (sprintId: string) =>
      apiFetch<void>(`/projects/${projectId}/sprints/${sprintId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.project(projectId).sprints }),
  })
}
