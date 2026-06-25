import { createFileRoute } from '@tanstack/react-router'
import { useProjectManage } from '../../../../../features/projects/team-queries'
import { ProjectSettings } from '../../../../../features/projects/project-settings'
import { Skeleton } from '../../../../../components/ui/skeleton'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/settings/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug, projectKey } = Route.useParams()
  const { workspace, project, canManage, isPending } = useProjectManage(workspaceSlug, projectKey)

  if (isPending) {
    return <Skeleton className="m-6 h-64" />
  }
  if (!workspace || !project) {
    return <p className="p-6 text-sm text-muted-foreground">Project not found.</p>
  }
  // Settings change names/keys and can delete the project — leads/admins only.
  if (!canManage) {
    return (
      <p className="p-6 text-sm text-muted-foreground">
        You don't have permission to manage this project's settings.
      </p>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 p-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Project settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage {project.name}'s name, key, and description.
        </p>
      </div>
      <ProjectSettings workspaceSlug={workspaceSlug} workspaceId={workspace.id} project={project} />
    </div>
  )
}
