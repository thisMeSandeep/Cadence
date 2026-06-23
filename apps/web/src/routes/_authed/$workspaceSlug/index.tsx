import { createFileRoute } from '@tanstack/react-router'
import { ProjectsList } from '../../../features/projects/projects-list'

export const Route = createFileRoute('/_authed/$workspaceSlug/')({ component: RouteComponent })

function RouteComponent() {
  const { workspaceSlug } = Route.useParams()
  return <ProjectsList workspaceSlug={workspaceSlug} />
}
