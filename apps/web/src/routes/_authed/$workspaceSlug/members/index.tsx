import { createFileRoute } from '@tanstack/react-router'
import { WorkspaceMembers } from '../../../../features/team/workspace-members'

export const Route = createFileRoute('/_authed/$workspaceSlug/members/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug } = Route.useParams()
  return <WorkspaceMembers workspaceSlug={workspaceSlug} />
}
