import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CreateCommentInput } from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

// A comment plus the resolved mentions and its reply subtree (the API returns a tree).
export type CommentNode = {
  id: string
  taskId: string
  authorId: string | null
  parentId: string | null
  body: string
  createdAt: string
  updatedAt: string
  mentionedUserIds: string[]
  replies: CommentNode[]
}

function commentsBase(projectId: string, taskId: string) {
  return `/projects/${projectId}/tasks/${taskId}/comments`
}

export function useComments(projectId: string, taskId: string) {
  return useQuery({
    queryKey: qk.project(projectId).task(taskId).comments,
    queryFn: () => apiFetch<CommentNode[]>(commentsBase(projectId, taskId)),
    enabled: Boolean(projectId && taskId),
  })
}

export function useAddComment(projectId: string, taskId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateCommentInput) =>
      apiFetch<CommentNode>(commentsBase(projectId, taskId), { method: 'POST', body: input }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).comments }),
  })
}

export function useUpdateComment(projectId: string, taskId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ commentId, body }: { commentId: string; body: string }) =>
      apiFetch<CommentNode>(`${commentsBase(projectId, taskId)}/${commentId}`, {
        method: 'PATCH',
        body: { body },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).comments }),
  })
}

export function useDeleteComment(projectId: string, taskId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (commentId: string) =>
      apiFetch<void>(`${commentsBase(projectId, taskId)}/${commentId}`, { method: 'DELETE' }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).comments }),
  })
}
