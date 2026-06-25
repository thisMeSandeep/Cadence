import { createFileRoute } from '@tanstack/react-router'
import { RisksPanel } from '../../../../../features/ai/risks-panel'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/risks/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug, projectKey } = Route.useParams()
  return <RisksPanel workspaceSlug={workspaceSlug} projectKey={projectKey} />
}
