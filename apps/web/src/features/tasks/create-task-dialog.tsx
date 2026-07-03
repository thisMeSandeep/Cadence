import { type ReactNode, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import {
  PRIORITIES,
  TASK_SIZES,
  TASK_STATUSES,
  type CreateTaskInput,
  type Priority,
  type TaskSize,
  type TaskStatus,
} from '@cadence/types'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/utils'
import { useProjectMembers } from '../projects/team-queries'
import { useCreateTask } from './hooks'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Spinner } from '../../components/ui/spinner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field'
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

const PRIORITY_LABELS: Record<Priority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

// Dot colors mirror the task badges' visual language so the modal reads as part
// of the same system (badges.tsx). Solid tokens since dots are small.
const STATUS_DOT: Record<TaskStatus, string> = {
  backlog: 'bg-muted-foreground/40',
  todo: 'bg-chart-2',
  in_progress: 'bg-chart-1',
  in_review: 'bg-chart-3',
  done: 'bg-primary',
}

const PRIORITY_DOT: Record<Priority, string> = {
  critical: 'bg-destructive',
  high: 'bg-chart-4',
  medium: 'bg-chart-2',
  low: 'bg-muted-foreground/50',
}

const NONE = 'none' // Select sentinel for "no value" (Radix items need non-empty values).

function Dot({ className }: { className: string }) {
  return <span className={cn('size-2 shrink-0 rounded-full', className)} />
}

// Small initial avatar for assignee rows.
function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
      {name.charAt(0).toUpperCase()}
    </span>
  )
}

type TitleForm = { title: string; description: string }

export function CreateTaskDialog({
  projectId,
  defaultStatus = 'backlog',
  children,
}: {
  projectId: string
  defaultStatus?: TaskStatus
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<TaskStatus>(defaultStatus)
  const [priority, setPriority] = useState<Priority>('medium')
  const [size, setSize] = useState<TaskSize | typeof NONE>(NONE)
  const [assigneeId, setAssigneeId] = useState<string>(NONE)

  const { data: members } = useProjectMembers(projectId)
  const create = useCreateTask(projectId)
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TitleForm>({ defaultValues: { title: '', description: '' } })

  function resetAll() {
    reset()
    setStatus(defaultStatus)
    setPriority('medium')
    setSize(NONE)
    setAssigneeId(NONE)
  }

  const onSubmit = handleSubmit(async (values) => {
    const input: CreateTaskInput = {
      title: values.title,
      description: values.description.trim() || undefined,
      status,
      priority,
      size: size === NONE ? undefined : size,
      assigneeId: assigneeId === NONE ? undefined : assigneeId,
    }
    try {
      await create.mutateAsync(input)
      toast.success('Task created')
      setOpen(false)
      resetAll()
    } catch (e) {
      setError('root', { message: e instanceof ApiError ? e.message : 'Could not create task' })
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) resetAll()
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        className="sm:max-w-lg"
        // A Select's list is portaled outside the dialog, so dismissing it with an
        // outside click is otherwise also seen as "interact outside the dialog" and
        // closes it. Ignore the interaction while any select popover is still open.
        onInteractOutside={(e) => {
          if (document.querySelector('[data-slot="select-content"]')) {
            e.preventDefault()
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>New task</DialogTitle>
          <DialogDescription>
            Capture the work, then set how it should be tracked.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit}>
          <FieldGroup>
            {errors.root && <FieldError errors={[errors.root]} />}
            <Field data-invalid={!!errors.title}>
              <FieldLabel htmlFor="title">Title</FieldLabel>
              <Input
                id="title"
                placeholder="What needs to be done?"
                autoComplete="off"
                aria-invalid={!!errors.title}
                {...register('title', { required: 'Title is required' })}
              />
              <FieldError errors={[errors.title]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <Textarea
                id="description"
                rows={3}
                placeholder="Add context, acceptance criteria, or links (optional)."
                className="resize-none"
                {...register('description')}
              />
            </Field>

            {/* Metadata — how the task is tracked, grouped under a divider so it
                reads as secondary to the title/description above. */}
            <div className="mt-1 border-t pt-4">
              <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                <Field>
                  <FieldLabel htmlFor="status">Status</FieldLabel>
                  <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
                    <SelectTrigger id="status" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          <Dot className={STATUS_DOT[s]} />
                          {STATUS_LABELS[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="priority">Priority</FieldLabel>
                  <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                    <SelectTrigger id="priority" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          <Dot className={PRIORITY_DOT[p]} />
                          {PRIORITY_LABELS[p]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="assignee">Assignee</FieldLabel>
                  <Select value={assigneeId} onValueChange={setAssigneeId}>
                    <SelectTrigger id="assignee" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>
                        <span className="text-muted-foreground">Unassigned</span>
                      </SelectItem>
                      {members?.map((m) => (
                        <SelectItem key={m.userId} value={m.userId}>
                          <Avatar name={m.name} />
                          {m.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field>
                  <FieldLabel htmlFor="size">Size</FieldLabel>
                  <Select value={size} onValueChange={(v) => setSize(v as TaskSize | typeof NONE)}>
                    <SelectTrigger id="size" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>
                        <span className="text-muted-foreground">None</span>
                      </SelectItem>
                      {TASK_SIZES.map((s) => (
                        <SelectItem key={s} value={s}>
                          <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-muted text-[10px] font-semibold text-muted-foreground">
                            {s}
                          </span>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </div>
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              Create task
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
