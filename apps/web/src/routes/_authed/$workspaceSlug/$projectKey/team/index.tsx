import { createFileRoute } from '@tanstack/react-router'
import { useProjectManage } from '../../../../../features/projects/team-queries'
import { ProjectMembers } from '../../../../../features/projects/project-members'
import { ProjectSettings } from '../../../../../features/projects/project-settings'
import { Skeleton } from '../../../../../components/ui/skeleton'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/team/')({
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

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-10 p-6">
      <ProjectMembers projectId={project.id} workspaceId={workspace.id} canManage={canManage} />
      {canManage && (
        <ProjectSettings workspaceSlug={workspaceSlug} workspaceId={workspace.id} project={project} />
      )}
    </div>
  )
}
