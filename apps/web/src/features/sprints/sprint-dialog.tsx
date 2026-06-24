import { type ReactNode, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import type { CreateSprintInput } from '@cadence/types'
import { ApiError } from '../../lib/api'
import { useCreateSprint, useUpdateSprint, type Sprint } from './queries'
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
import { Field, FieldError, FieldGroup, FieldLabel } from '../../components/ui/field'

type SprintForm = {
  name: string
  goal: string
  startDate: string
  endDate: string
  capacity: string
}

function toDefaults(sprint?: Sprint): SprintForm {
  return {
    name: sprint?.name ?? '',
    goal: sprint?.goal ?? '',
    startDate: sprint?.startDate ?? '',
    endDate: sprint?.endDate ?? '',
    capacity: sprint?.capacity != null ? String(sprint.capacity) : '',
  }
}

export function SprintDialog({
  projectId,
  sprint,
  children,
}: {
  projectId: string
  sprint?: Sprint
  children: ReactNode
}) {
  const isEdit = Boolean(sprint)
  const [open, setOpen] = useState(false)
  const create = useCreateSprint(projectId)
  const update = useUpdateSprint(projectId)
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SprintForm>({ defaultValues: toDefaults(sprint) })

  const onSubmit = handleSubmit(async (values) => {
    // Empty optional fields are omitted; ISO-date fields can't be "".
    const input: CreateSprintInput = {
      name: values.name,
      goal: values.goal.trim() || undefined,
      startDate: values.startDate || undefined,
      endDate: values.endDate || undefined,
      capacity: values.capacity === '' ? undefined : Number(values.capacity),
    }
    try {
      if (sprint) {
        await update.mutateAsync({ sprintId: sprint.id, patch: input })
        toast.success('Sprint updated')
      } else {
        await create.mutateAsync(input)
        toast.success('Sprint created')
      }
      setOpen(false)
    } catch (e) {
      setError('root', { message: e instanceof ApiError ? e.message : 'Could not save sprint' })
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) reset(toDefaults(sprint)) // reseed each open (edit reflects latest)
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit sprint' : 'New sprint'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Update this sprint’s details.' : 'Plan a new sprint for this project.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit}>
          <FieldGroup>
            {errors.root && <FieldError errors={[errors.root]} />}
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                aria-invalid={!!errors.name}
                {...register('name', { required: 'Name is required' })}
              />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field>
              <FieldLabel htmlFor="goal">Goal</FieldLabel>
              <Textarea id="goal" {...register('goal')} placeholder="What this sprint aims to achieve" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="startDate">Start date</FieldLabel>
                <Input id="startDate" type="date" {...register('startDate')} />
              </Field>
              <Field>
                <FieldLabel htmlFor="endDate">End date</FieldLabel>
                <Input id="endDate" type="date" {...register('endDate')} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="capacity">Capacity (points)</FieldLabel>
              <Input id="capacity" type="number" min={0} {...register('capacity')} />
            </Field>
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              {isEdit ? 'Save changes' : 'Create sprint'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
