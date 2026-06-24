import { createFileRoute } from '@tanstack/react-router'
import { WorkspaceSettings } from '../../../../features/workspaces/workspace-settings'

export const Route = createFileRoute('/_authed/$workspaceSlug/settings/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug } = Route.useParams()
  return <WorkspaceSettings workspaceSlug={workspaceSlug} />
}
