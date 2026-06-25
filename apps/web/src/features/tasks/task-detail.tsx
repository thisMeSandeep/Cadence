import { useState } from 'react'
import {
  PRIORITIES,
  TASK_SIZES,
  TASK_STATUSES,
  type Priority,
  type TaskSize,
  type TaskStatus,
  type UpdateTaskInput,
} from '@cadence/types'
import type { Task } from './hooks'
import type { ProjectMember } from '../projects/team-queries'
import { SubTasks } from './subtasks'
import { Relations } from './relations'
import { Attachments } from './attachments'
import { Comments } from './comments'
import { ActivityFeed } from './activity'
import { BlockedField } from './task-fields/blocked-field'
import { ExpandDescriptionButton } from '../ai/expand-description'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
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

// The task detail content: a two-column body (fields + sidebar). The editable
// title and the surrounding chrome (drawer header/footer) live in the parent so
// the same body can be embedded anywhere. Edits auto-save on change/blur via the
// supplied `patch`.
export function TaskDetailBody({
  projectId,
  task,
  members,
  patch,
}: {
  projectId: string
  task: Task
  members: ProjectMember[] | undefined
  patch: (patch: UpdateTaskInput, label: string) => void
}) {
  const [description, setDescription] = useState(task.description ?? '')
  // Re-seed the local field when the drawer swaps to a different task.
  const [seededId, setSeededId] = useState(task.id)
  if (seededId !== task.id) {
    setDescription(task.description ?? '')
    setSeededId(task.id)
  }

  const memberName = (id: string | null) =>
    (id && members?.find((m) => m.userId === id)?.name) || (id ? id : '—')

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_260px]">
      <div className="flex flex-col gap-4">
        <Field>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor="description">Description</FieldLabel>
            <ExpandDescriptionButton
              title={task.title}
              description={description}
              onExpanded={setDescription}
            />
          </div>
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
        <Relations projectId={projectId} taskId={task.id} />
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
