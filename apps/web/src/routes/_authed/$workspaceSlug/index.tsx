import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/$workspaceSlug/')({ component: RouteComponent })

function RouteComponent() {
  const { workspaceSlug } = Route.useParams()
  return <div className="p-8 text-muted-foreground">TODO: projects in {workspaceSlug}</div>
}
