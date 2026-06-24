import { createFileRoute } from '@tanstack/react-router'
import { SprintDetail } from '../../../../../../features/sprints/sprint-detail'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/sprints/$sprintId/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug, projectKey, sprintId } = Route.useParams()
  return <SprintDetail workspaceSlug={workspaceSlug} projectKey={projectKey} sprintId={sprintId} />
}
