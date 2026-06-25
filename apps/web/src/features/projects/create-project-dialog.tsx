import { type ReactNode, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Icon } from '@iconify/react'
import { Check } from 'lucide-react'
import { createProjectSchema, type CreateProjectInput } from '@cadence/types'
import { ApiError } from '../../lib/api'
import { useCreateProject } from './queries'
import { PROJECT_ICONS, DEFAULT_PROJECT_ICON } from './project-icons'
import { cn } from '../../lib/utils'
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field'

// A valid key: uppercase letters/numbers, starts with a letter, max 10.
function deriveKey(name: string) {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/^[0-9]+/, '')
    .slice(0, 10)
}

export function CreateProjectDialog({
  workspaceSlug,
  workspaceId,
  children,
}: {
  workspaceSlug: string
  workspaceId: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const create = useCreateProject(workspaceId)
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    watch,
    formState: { errors, dirtyFields, isSubmitting },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { name: '', key: '', description: '', icon: DEFAULT_PROJECT_ICON.id },
  })

  const selectedIcon = watch('icon')

  const onSubmit = handleSubmit(async (values) => {
    try {
      const project = await create.mutateAsync(values)
      setOpen(false)
      reset()
      navigate({
        to: '/$workspaceSlug/$projectKey/board',
        params: { workspaceSlug, projectKey: project.key },
      })
    } catch (e) {
      setError('root', { message: e instanceof ApiError ? e.message : 'Could not create project' })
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
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create project</DialogTitle>
          <DialogDescription>Projects hold sprints, tasks, and a board.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit}>
          <FieldGroup>
            {errors.root && <FieldError errors={[errors.root]} />}
            <Field>
              <FieldLabel>Icon</FieldLabel>
              <div className="flex flex-wrap gap-1.5">
                {PROJECT_ICONS.map((option) => {
                  const active = selectedIcon === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      title={option.label}
                      aria-label={option.label}
                      aria-pressed={active}
                      onClick={() => setValue('icon', option.id, { shouldDirty: true })}
                      className={cn(
                        'relative flex size-9 items-center justify-center rounded-lg border transition-colors',
                        active
                          ? 'border-primary ring-2 ring-primary/30'
                          : 'border-transparent bg-muted hover:bg-accent',
                      )}
                    >
                      <Icon icon={option.icon} className="size-5" />
                      {active && (
                        <span className="absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="size-2.5" />
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </Field>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                aria-invalid={!!errors.name}
                {...register('name', {
                  onChange: (e) => {
                    if (!dirtyFields.key) {
                      setValue('key', deriveKey(e.target.value), { shouldValidate: true })
                    }
                  },
                })}
              />
              <FieldError errors={[errors.name]} />
            </Field>
            <Field data-invalid={!!errors.key}>
              <FieldLabel htmlFor="key">Key</FieldLabel>
              <Input id="key" aria-invalid={!!errors.key} {...register('key')} />
              <FieldDescription>Task prefix, e.g. ENG-123. 2–10 uppercase letters/numbers.</FieldDescription>
              <FieldError errors={[errors.key]} />
            </Field>
            <Field data-invalid={!!errors.description}>
              <FieldLabel htmlFor="description">Description (optional)</FieldLabel>
              <Textarea id="description" aria-invalid={!!errors.description} {...register('description')} />
              <FieldError errors={[errors.description]} />
            </Field>
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Spinner data-icon="inline-start" />}
              Create project
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
