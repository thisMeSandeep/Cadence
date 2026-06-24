import { Fragment, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ApiError } from '../../lib/api'
import { useSession } from '../../hooks/use-session'
import { useProjectMembers, type ProjectMember } from '../projects/team-queries'
import {
  useComments,
  useAddComment,
  useUpdateComment,
  useDeleteComment,
  type CommentNode,
} from './comment-hooks'
import { MentionInput, initials } from './mention-input'
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'

const MENTION = /@\[([^\]]*)\]\(([^)]+)\)/g

// Render a stored body, turning @[Name](id) tokens into chips. Mentions that
// resolve to a current project member are emphasized; stale ones stay muted.
function renderBody(body: string, memberIds: Set<string>) {
  const out: React.ReactNode[] = []
  let last = 0
  let match: RegExpExecArray | null
  MENTION.lastIndex = 0
  let key = 0
  while ((match = MENTION.exec(body))) {
    if (match.index > last) out.push(<Fragment key={key++}>{body.slice(last, match.index)}</Fragment>)
    const [, name, id] = match
    out.push(
      <span
        key={key++}
        className={
          memberIds.has(id)
            ? 'rounded bg-primary/15 px-1 font-medium text-primary'
            : 'rounded bg-muted px-1 text-muted-foreground'
        }
      >
        @{name}
      </span>,
    )
    last = match.index + match[0].length
  }
  if (last < body.length) out.push(<Fragment key={key++}>{body.slice(last)}</Fragment>)
  return out
}

function timeAgo(iso: string) {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
  for (const [unit, secs] of units) {
    if (Math.abs(seconds) >= secs) return rtf.format(-Math.round(seconds / secs), unit)
  }
  return 'just now'
}

export function Comments({ projectId, taskId }: { projectId: string; taskId: string }) {
  const { data: session } = useSession()
  const { data: members } = useProjectMembers(projectId)
  const { data: thread, isPending } = useComments(projectId, taskId)
  const add = useAddComment(projectId, taskId)
  const [body, setBody] = useState('')
  // Bumped to remount (clear) the uncontrolled editor after a successful post.
  const [composerKey, setComposerKey] = useState(0)

  const memberList = members ?? []
  const memberIds = useMemo(() => new Set(memberList.map((m) => m.userId)), [memberList])
  const memberById = useMemo(
    () => new Map(memberList.map((m) => [m.userId, m])),
    [memberList],
  )
  const myRole = memberList.find((m) => m.userId === session?.user.id)?.role

  function post() {
    const value = body.trim()
    if (!value) return
    add.mutate(
      { body: value },
      {
        onSuccess: () => {
          setBody('')
          setComposerKey((k) => k + 1)
        },
        onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not post comment'),
      },
    )
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-sm font-medium">Comments</h2>

      {isPending ? (
        <Skeleton className="h-24" />
      ) : thread && thread.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {thread.map((node) => (
            <CommentItem
              key={node.id}
              node={node}
              depth={0}
              projectId={projectId}
              taskId={taskId}
              members={memberList}
              memberIds={memberIds}
              memberById={memberById}
              currentUserId={session?.user.id}
              myRole={myRole}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No comments yet.</p>
      )}

      <div className="flex flex-col gap-2">
        <MentionInput
          key={composerKey}
          onChange={setBody}
          members={memberList}
          placeholder="Write a comment… use @ to mention a teammate"
          onSubmit={post}
        />
        <div className="flex items-center justify-end gap-2">
          <span className="mr-auto text-xs text-muted-foreground">⌘↵ to send</span>
          <Button size="sm" disabled={!body.trim() || add.isPending} onClick={post}>
            Comment
          </Button>
        </div>
      </div>
    </section>
  )
}

function CommentItem({
  node,
  depth,
  projectId,
  taskId,
  members,
  memberIds,
  memberById,
  currentUserId,
  myRole,
}: {
  node: CommentNode
  depth: number
  projectId: string
  taskId: string
  members: ProjectMember[]
  memberIds: Set<string>
  memberById: Map<string, ProjectMember>
  currentUserId?: string
  myRole?: string
}) {
  const update = useUpdateComment(projectId, taskId)
  const remove = useDeleteComment(projectId, taskId)
  const [replying, setReplying] = useState(false)
  const [reply, setReply] = useState('')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(node.body)

  const add = useAddComment(projectId, taskId)
  const author = node.authorId ? memberById.get(node.authorId) : undefined
  const authorName = author?.name ?? 'Unknown'
  const isAuthor = Boolean(currentUserId && node.authorId === currentUserId)
  const canDelete = isAuthor || myRole === 'lead'
  const edited = node.updatedAt !== node.createdAt

  function submitReply() {
    const value = reply.trim()
    if (!value) return
    add.mutate(
      { body: value, parentId: node.id },
      {
        onSuccess: () => {
          setReply('')
          setReplying(false)
        },
        onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not reply'),
      },
    )
  }

  function submitEdit() {
    const value = draft.trim()
    if (!value) return
    update.mutate(
      { commentId: node.id, body: value },
      {
        onSuccess: () => setEditing(false),
        onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not edit comment'),
      },
    )
  }

  return (
    <li className={depth > 0 ? 'ml-6 border-l pl-4' : undefined}>
      <div className="flex gap-3">
        <Avatar className="size-7 shrink-0">
          {author?.image && <AvatarImage src={author.image} alt="" />}
          <AvatarFallback className="text-[10px]">{initials(authorName)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-medium">{authorName}</span>
            <span className="text-xs text-muted-foreground">{timeAgo(node.createdAt)}</span>
            {edited && <span className="text-xs text-muted-foreground">(edited)</span>}
          </div>

          {editing ? (
            <div className="flex flex-col gap-2">
              <MentionInput
                initialValue={node.body}
                onChange={setDraft}
                members={members}
                onSubmit={submitEdit}
                autoFocus
              />
              <div className="flex gap-2">
                <Button size="sm" disabled={!draft.trim() || update.isPending} onClick={submitEdit}>
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setDraft(node.body)
                    setEditing(false)
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm whitespace-pre-wrap break-words">
              {renderBody(node.body, memberIds)}
            </p>
          )}

          {!editing && (
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <button type="button" className="hover:text-foreground" onClick={() => setReplying((v) => !v)}>
                Reply
              </button>
              {isAuthor && (
                <button
                  type="button"
                  className="hover:text-foreground"
                  onClick={() => {
                    setDraft(node.body)
                    setEditing(true)
                  }}
                >
                  Edit
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  className="hover:text-destructive"
                  onClick={() =>
                    remove.mutate(node.id, {
                      onError: (e) =>
                        toast.error(e instanceof ApiError ? e.message : 'Could not delete comment'),
                    })
                  }
                >
                  Delete
                </button>
              )}
            </div>
          )}

          {replying && (
            <div className="mt-2 flex flex-col gap-2">
              <MentionInput
                onChange={setReply}
                members={members}
                placeholder={`Reply to ${authorName}…`}
                onSubmit={submitReply}
                autoFocus
              />
              <div className="flex gap-2">
                <Button size="sm" disabled={!reply.trim() || add.isPending} onClick={submitReply}>
                  Reply
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setReplying(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {node.replies.length > 0 && (
        <ul className="mt-4 flex flex-col gap-4">
          {node.replies.map((child) => (
            <CommentItem
              key={child.id}
              node={child}
              depth={depth + 1}
              projectId={projectId}
              taskId={taskId}
              members={members}
              memberIds={memberIds}
              memberById={memberById}
              currentUserId={currentUserId}
              myRole={myRole}
            />
          ))}
        </ul>
      )}
    </li>
  )
}
