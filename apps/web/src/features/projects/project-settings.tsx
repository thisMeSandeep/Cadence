import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { updateProjectSchema, type UpdateProjectInput } from '@cadence/types'
import { ApiError } from '../../lib/api'
import type { Project } from './queries'
import { useDeleteProject, useUpdateProject } from './team-queries'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Spinner } from '../../components/ui/spinner'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import {
  Field,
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

export function ProjectSettings({
  workspaceSlug,
  workspaceId,
  project,
}: {
  workspaceSlug: string
  workspaceId: string
  project: Project
}) {
  const navigate = useNavigate()
  const update = useUpdateProject(workspaceId, project.id)
  const remove = useDeleteProject(workspaceId, project.id)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UpdateProjectInput>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: { name: project.name, description: project.description ?? '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      await update.mutateAsync(values)
      toast.success('Project updated')
    } catch (e) {
      setError('root', { message: e instanceof ApiError ? e.message : 'Could not update project' })
    }
  })

  return (
    <section className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <CardDescription>Rename the project or update its description.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit}>
            <FieldGroup>
              {errors.root && <FieldError errors={[errors.root]} />}
              <Field data-invalid={!!errors.name}>
                <FieldLabel htmlFor="name">Name</FieldLabel>
                <Input id="name" aria-invalid={!!errors.name} {...register('name')} />
                <FieldError errors={[errors.name]} />
              </Field>
              <Field data-invalid={!!errors.description}>
                <FieldLabel htmlFor="description">Description</FieldLabel>
                <Textarea id="description" aria-invalid={!!errors.description} {...register('description')} />
                <FieldError errors={[errors.description]} />
              </Field>
              <Button type="submit" className="self-start" disabled={isSubmitting || !isDirty}>
                {isSubmitting && <Spinner data-icon="inline-start" />}
                Save changes
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle>Delete project</CardTitle>
          <CardDescription>
            Permanently deletes this project and all its sprints, tasks, and comments.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">Delete project</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {project.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This can't be undone. All sprints, tasks, and comments in this project are removed.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() =>
                    remove.mutate(undefined, {
                      onSuccess: () => {
                        toast.success('Project deleted')
                        navigate({ to: '/$workspaceSlug', params: { workspaceSlug } })
                      },
                      onError: (e) =>
                        toast.error(e instanceof ApiError ? e.message : 'Could not delete project'),
                    })
                  }
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </CardContent>
      </Card>
    </section>
  )
}
