import { Outlet, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey')({ component: Layout })

function Layout() {
  const { projectKey } = Route.useParams()
  // Project shell — board/list/backlog/sprints/team tabs land here (later step).
  return (
    <div className="p-8">
      <div className="text-sm text-muted-foreground">project: {projectKey}</div>
      <Outlet />
    </div>
  )
}
