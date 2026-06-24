import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { RelationType } from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

// The read type adds the derived inverse "blocked_by" (D2) on top of the stored types.
export type ReadRelationType = RelationType | 'blocked_by'

export type Relation = {
  id: string
  type: ReadRelationType
  relatedTaskId: string
}

function relationsBase(projectId: string, taskId: string) {
  return `/projects/${projectId}/tasks/${taskId}/relations`
}

export function useRelations(projectId: string, taskId: string) {
  return useQuery({
    queryKey: qk.project(projectId).task(taskId).relations,
    queryFn: () => apiFetch<Relation[]>(relationsBase(projectId, taskId)),
    enabled: Boolean(projectId && taskId),
  })
}

export function useAddRelation(projectId: string, taskId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ type, targetTaskId }: { type: ReadRelationType; targetTaskId: string }) => {
      // "blocked_by" isn't a stored type — it's the inverse of "blocks". To say
      // "this task is blocked by X", create "X blocks this" on X's own relations.
      if (type === 'blocked_by') {
        return apiFetch<Relation>(relationsBase(projectId, targetTaskId), {
          method: 'POST',
          body: { targetTaskId: taskId, type: 'blocks' },
        })
      }
      return apiFetch<Relation>(relationsBase(projectId, taskId), {
        method: 'POST',
        body: { targetTaskId, type },
      })
    },
    onSuccess: (_data, { targetTaskId }) => {
      // This task's list always reflects both directions; refresh the target's too.
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).relations })
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(targetTaskId).relations })
    },
  })
}

export function useDeleteRelation(projectId: string, taskId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    // The delete endpoint matches a relation on either side, so removing from this
    // task works for derived (inverse) relations too.
    mutationFn: (relationId: string) =>
      apiFetch<void>(`${relationsBase(projectId, taskId)}/${relationId}`, { method: 'DELETE' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).relations }),
  })
}
