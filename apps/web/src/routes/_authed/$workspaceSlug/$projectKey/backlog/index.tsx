import { createFileRoute } from '@tanstack/react-router'
import { Backlog } from '../../../../../features/backlog/backlog'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/backlog/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug, projectKey } = Route.useParams()
  return <Backlog workspaceSlug={workspaceSlug} projectKey={projectKey} />
}
