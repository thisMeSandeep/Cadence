import { useState } from 'react'
import { toast } from 'sonner'
import {
  PRIORITIES,
  TASK_SIZES,
  TASK_STATUSES,
  type Priority,
  type TaskSize,
  type TaskStatus,
  type UpdateTaskInput,
} from '@cadence/types'
import { ApiError } from '../../lib/api'
import { useResolvedProject } from '../projects/queries'
import { useProjectMembers } from '../projects/team-queries'
import { useTask, useUpdateTask } from './hooks'
import { SubTasks } from './subtasks'
import { Relations } from './relations'
import { Attachments } from './attachments'
import { Comments } from './comments'
import { ActivityFeed } from './activity'
import { BlockedField } from './task-fields/blocked-field'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Skeleton } from '../../components/ui/skeleton'
import { Field, FieldLabel } from '../../components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select'

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  todo: 'To do',
  in_progress: 'In progress',
  in_review: 'In review',
  done: 'Done',
}
const NONE = 'none'

export function TaskDetail({
  workspaceSlug,
  projectKey,
  taskId,
}: {
  workspaceSlug: string
  projectKey: string
  taskId: string
}) {
  const { project, isPending: projectPending } = useResolvedProject(workspaceSlug, projectKey)
  const projectId = project?.id ?? ''
  const { data: members } = useProjectMembers(projectId)
  const { data: task, isPending } = useTask(projectId, taskId)
  const update = useUpdateTask(projectId)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  // Seed the local text fields once the task loads.
  const [seededId, setSeededId] = useState<string | null>(null)
  if (task && seededId !== task.id) {
    setTitle(task.title)
    setDescription(task.description ?? '')
    setSeededId(task.id)
  }

  if (projectPending || isPending) {
    return <Skeleton className="m-6 h-96" />
  }
  if (!task) {
    return <p className="p-6 text-sm text-muted-foreground">Task not found.</p>
  }

  function patch(patch: UpdateTaskInput, label: string) {
    update.mutate(
      { taskId, patch },
      { onError: (e) => toast.error(e instanceof ApiError ? e.message : `Could not update ${label}`) },
    )
  }

  const memberName = (id: string | null) =>
    (id && members?.find((m) => m.userId === id)?.name) || (id ? id : '—')

  return (
    <div className="mx-auto grid max-w-4xl gap-8 p-6 md:grid-cols-[1fr_260px]">
      <div className="flex flex-col gap-4">
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => title.trim() && title !== task.title && patch({ title: title.trim() }, 'title')}
          className="h-auto border-0 px-0 text-xl font-semibold shadow-none focus-visible:ring-0"
        />
        <Field>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={() =>
              description !== (task.description ?? '') &&
              patch({ description: description.trim() || null }, 'description')
            }
            className="min-h-32"
          />
        </Field>
        <SubTasks projectId={projectId} taskId={task.id} />
        <Relations
          projectId={projectId}
          taskId={task.id}
          workspaceSlug={workspaceSlug}
          projectKey={projectKey}
        />
        <Attachments projectId={projectId} taskId={task.id} />
        <Comments projectId={projectId} taskId={task.id} />
        <ActivityFeed projectId={projectId} taskId={task.id} />
      </div>

      <aside className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor="status">Status</FieldLabel>
          <Select value={task.status} onValueChange={(v) => patch({ status: v as TaskStatus }, 'status')}>
            <SelectTrigger id="status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TASK_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="priority">Priority</FieldLabel>
          <Select value={task.priority} onValueChange={(v) => patch({ priority: v as Priority }, 'priority')}>
            <SelectTrigger id="priority" className="capitalize">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p} className="capitalize">
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="assignee">Assignee</FieldLabel>
          <Select
            value={task.assigneeId ?? NONE}
            onValueChange={(v) => patch({ assigneeId: v === NONE ? null : v }, 'assignee')}
          >
            <SelectTrigger id="assignee">
              <SelectValue placeholder="Unassigned" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Unassigned</SelectItem>
              {members?.map((m) => (
                <SelectItem key={m.userId} value={m.userId}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="size">Size</FieldLabel>
          <Select
            value={task.size ?? NONE}
            onValueChange={(v) => patch({ size: v === NONE ? null : (v as TaskSize) }, 'size')}
          >
            <SelectTrigger id="size">
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>None</SelectItem>
              {TASK_SIZES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="dueDate">Due date</FieldLabel>
          <Input
            id="dueDate"
            type="date"
            value={task.dueDate ?? ''}
            onChange={(e) => patch({ dueDate: e.target.value || null }, 'due date')}
          />
        </Field>

        <BlockedField
          isBlocked={task.isBlocked}
          blockerNote={task.blockerNote}
          onChange={(p) => patch(p, 'blocked')}
        />

        <Field>
          <FieldLabel>Reporter</FieldLabel>
          <p className="text-sm text-muted-foreground">{memberName(task.reporterId)}</p>
        </Field>
      </aside>
    </div>
  )
}
