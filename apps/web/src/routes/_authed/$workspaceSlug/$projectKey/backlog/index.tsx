import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/backlog/')({ component: RouteComponent })

function RouteComponent() {
  return <div className="p-8 text-muted-foreground">TODO: backlog</div>
}
