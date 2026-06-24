import { type ReactNode, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { createWorkspaceSchema, type CreateWorkspaceInput } from '@cadence/types'
import { ApiError } from '../../lib/api'
import { useCreateWorkspace } from './queries'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field'

// Lowercase, hyphen-separated, no leading/trailing or doubled hyphens.
function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function CreateWorkspaceDialog({
  children,
  open: openProp,
  onOpenChange,
}: {
  children?: ReactNode
  // Controlled mode (e.g. opened from a menu item with no trigger).
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [openState, setOpenState] = useState(false)
  const controlled = openProp !== undefined
  const open = controlled ? openProp : openState
  const setOpen = (next: boolean) => {
    if (!controlled) setOpenState(next)
    onOpenChange?.(next)
  }
  const navigate = useNavigate()
  const create = useCreateWorkspace()
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm<CreateWorkspaceInput>({
    resolver: zodResolver(createWorkspaceSchema),
    defaultValues: { name: '', slug: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      const ws = await create.mutateAsync(values)
      setOpen(false)
      reset()
      navigate({ to: '/$workspaceSlug', params: { workspaceSlug: ws.slug } })
    } catch (e) {
      const message = e instanceof ApiError ? e.message : 'Could not create workspace'
      setError('root', { message })
    }
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
    >
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create workspace</DialogTitle>
          <DialogDescription>A workspace holds your team's projects.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit}>
          <FieldGroup>
            {errors.root && <FieldError errors={[errors.root]} />}
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                aria-invalid={!!errors.name}
                {...register('name', {
                  // Auto-fill the slug from the name until the user edits it.
                  onChange: (e) => {
                    if (!dirtyFields.slug) {
                      setValue('slug', slugify(e.target.value), { shouldValidate: true })
                    }
                  },
                })}
              />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.slug}>
              <FieldLabel htmlFor="slug">Slug</FieldLabel>
              <Input id="slug" aria-invalid={!!errors.slug} {...register('slug')} />
              <FieldDescription>Used in URLs — lowercase letters, numbers, and hyphens.</FieldDescription>
              <FieldError errors={[errors.slug]} />
            </Field>
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              Create workspace
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
