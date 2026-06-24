import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  CreateSprintInput,
  SprintStatus,
  TaskStatus,
  UpdateSprintInput,
} from '@cadence/types'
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

// --- Read-only insight surfaces (derived server-side from the sprint's tasks). ---

export type SprintProgress = {
  total: number
  done: number
  byStatus: Record<TaskStatus, number>
}
export type SprintCapacity = {
  capacity: number | null
  committed: number
  remaining: number | null
}
export type WorkloadEntry = { assigneeId: string | null; taskCount: number; points: number }

export function useSprintProgress(projectId: string, sprintId: string) {
  return useQuery({
    queryKey: [...sprintDetailKey(projectId, sprintId), 'progress'] as const,
    queryFn: () => apiFetch<SprintProgress>(`/projects/${projectId}/sprints/${sprintId}/progress`),
    enabled: Boolean(projectId && sprintId),
  })
}

export function useSprintCapacity(projectId: string, sprintId: string) {
  return useQuery({
    queryKey: [...sprintDetailKey(projectId, sprintId), 'capacity'] as const,
    queryFn: () => apiFetch<SprintCapacity>(`/projects/${projectId}/sprints/${sprintId}/capacity`),
    enabled: Boolean(projectId && sprintId),
  })
}

export function useSprintWorkload(projectId: string, sprintId: string) {
  return useQuery({
    queryKey: [...sprintDetailKey(projectId, sprintId), 'workload'] as const,
    queryFn: () => apiFetch<WorkloadEntry[]>(`/projects/${projectId}/sprints/${sprintId}/workload`),
    enabled: Boolean(projectId && sprintId),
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
