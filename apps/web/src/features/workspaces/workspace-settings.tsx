import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { Trash2 } from 'lucide-react'
import { updateWorkspaceSchema, type UpdateWorkspaceInput } from '@cadence/types'
import { ApiError } from '../../lib/api'
import { useWorkspaces, useUpdateWorkspace, useDeleteWorkspace } from './queries'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Spinner } from '../../components/ui/spinner'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../../components/ui/alert-dialog'

export function WorkspaceSettings({ workspaceSlug }: { workspaceSlug: string }) {
  const { data: workspaces, isPending } = useWorkspaces()
  const ws = workspaces?.find((w) => w.slug === workspaceSlug)

  if (isPending) {
    return <Skeleton className="m-6 h-64 max-w-2xl" />
  }
  if (!ws) {
    return <p className="p-6 text-sm text-muted-foreground">Workspace not found.</p>
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="text-xl font-semibold tracking-tight">Workspace settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Manage {ws.name}&apos;s name and URL.
      </p>
      {ws.role === 'admin' ? (
        <SettingsForm
          key={ws.id}
          workspaceId={ws.id}
          name={ws.name}
          slug={ws.slug}
          description={ws.description}
        />
      ) : (
        <ReadOnly name={ws.name} slug={ws.slug} description={ws.description} />
      )}
    </div>
  )
}

function SettingsForm({
  workspaceId,
  name,
  slug,
  description,
}: {
  workspaceId: string
  name: string
  slug: string
  description: string | null
}) {
  const navigate = useNavigate()
  const update = useUpdateWorkspace(workspaceId)
  const remove = useDeleteWorkspace()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<UpdateWorkspaceInput>({
    resolver: zodResolver(updateWorkspaceSchema),
    defaultValues: { name, slug, description: description ?? '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      const updated = await update.mutateAsync(values)
      toast.success('Workspace updated')
      // The slug lives in the URL — follow it if it changed.
      if (updated.slug !== slug) {
        navigate({
          to: '/$workspaceSlug/settings',
          params: { workspaceSlug: updated.slug },
        })
      }
    } catch (e) {
      setError('root', {
        message: e instanceof ApiError ? e.message : 'Could not update workspace',
      })
    }
  })

  async function onDelete() {
    try {
      await remove.mutateAsync(workspaceId)
      toast.success('Workspace deleted')
      navigate({ to: '/home' })
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not delete workspace')
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-8">
      <form onSubmit={onSubmit} className="rounded-lg border bg-card p-5 shadow-xs">
        <FieldGroup>
          {errors.root && <FieldError errors={[errors.root]} />}
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input id="name" aria-invalid={!!errors.name} {...register('name')} />
            <FieldError errors={[errors.name]} />
          </Field>
          <Field data-invalid={!!errors.slug}>
            <FieldLabel htmlFor="slug">Slug</FieldLabel>
            <Input id="slug" aria-invalid={!!errors.slug} {...register('slug')} />
            <FieldDescription>
              Used in URLs — lowercase letters, numbers, and hyphens. Changing this
              changes every link to this workspace.
            </FieldDescription>
            <FieldError errors={[errors.slug]} />
          </Field>
          <Field data-invalid={!!errors.description}>
            <FieldLabel htmlFor="description">
              Description <span className="text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Textarea
              id="description"
              rows={3}
              placeholder="What is this workspace for?"
              aria-invalid={!!errors.description}
              {...register('description')}
            />
            <FieldError errors={[errors.description]} />
          </Field>
        </FieldGroup>
        <div className="mt-6 flex justify-end">
          <Button type="submit" disabled={!isDirty || isSubmitting}>
            {isSubmitting && <Spinner data-icon="inline-start" />}
            Save changes
          </Button>
        </div>
      </form>

      <section className="rounded-lg border border-destructive/30 bg-destructive/5 p-5">
        <h2 className="text-sm font-semibold text-destructive">Danger zone</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Deleting a workspace permanently removes its projects, sprints, and tasks.
          This cannot be undone.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="mt-4">
              <Trash2 data-icon="inline-start" />
              Delete workspace
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this workspace?</AlertDialogTitle>
              <AlertDialogDescription>
                Everything in this workspace — projects, sprints, tasks, and
                comments — will be permanently deleted.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDelete}
                disabled={remove.isPending}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {remove.isPending && <Spinner data-icon="inline-start" />}
                Delete workspace
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    </div>
  )
}

function ReadOnly({
  name,
  slug,
  description,
}: {
  name: string
  slug: string
  description: string | null
}) {
  return (
    <div className="mt-6 rounded-lg border bg-card p-5 shadow-xs">
      <dl className="flex flex-col gap-4 text-sm">
        <div>
          <dt className="text-muted-foreground">Name</dt>
          <dd className="mt-0.5 font-medium">{name}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Slug</dt>
          <dd className="mt-0.5 font-mono">/{slug}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Description</dt>
          <dd className="mt-0.5 whitespace-pre-wrap">
            {description || <span className="text-muted-foreground">—</span>}
          </dd>
        </div>
      </dl>
      <p className="mt-4 text-sm text-muted-foreground">
        Only workspace admins can change these settings.
      </p>
    </div>
  )
}
