import { createFileRoute } from '@tanstack/react-router'
import { SprintsList } from '../../../../../features/sprints/sprints-list'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/sprints/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug, projectKey } = Route.useParams()
  return <SprintsList workspaceSlug={workspaceSlug} projectKey={projectKey} />
}
