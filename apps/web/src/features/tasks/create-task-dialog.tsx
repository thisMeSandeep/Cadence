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

const NONE = 'none' // Select sentinel for "no value" (Radix items need non-empty values).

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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New task</DialogTitle>
          <DialogDescription>Add a task to this project.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit}>
          <FieldGroup>
            {errors.root && <FieldError errors={[errors.root]} />}
            <Field data-invalid={!!errors.title}>
              <FieldLabel htmlFor="title">Title</FieldLabel>
              <Input
                id="title"
                aria-invalid={!!errors.title}
                {...register('title', { required: 'Title is required' })}
              />
              <FieldError errors={[errors.title]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <Textarea id="description" {...register('description')} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="status">Status</FieldLabel>
                <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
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
                <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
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
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger id="assignee">
                    <SelectValue />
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
                <Select value={size} onValueChange={(v) => setSize(v as TaskSize | typeof NONE)}>
                  <SelectTrigger id="size">
                    <SelectValue />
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
            </div>
          </FieldGroup>
          <DialogFooter className="mt-6">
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
