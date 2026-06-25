import { Link, Outlet, createFileRoute, useParams } from '@tanstack/react-router'
import { FolderKanban, Settings, Users } from 'lucide-react'

export const Route = createFileRoute('/_authed/$workspaceSlug')({ component: Layout })

const base =
  'flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground'
const active = 'flex items-center gap-1.5 text-sm font-medium text-foreground'

function Layout() {
  const { workspaceSlug } = Route.useParams()
  // The Projects/Members/Settings tabs are workspace-scoped. Inside a project
  // (projectKey present) the project route renders its own header + tabs, so
  // showing this bar too is redundant and confusing — render only the outlet.
  const { projectKey } = useParams({ strict: false })
  if (projectKey) return <Outlet />

  return (
    <div>
      <nav className="flex items-center gap-4 border-b px-6 py-2.5">
        <Link
          to="/$workspaceSlug"
          params={{ workspaceSlug }}
          activeOptions={{ exact: true }}
          activeProps={{ className: active }}
          className={base}
        >
          <FolderKanban className="size-4" />
          Projects
        </Link>
        <Link
          to="/$workspaceSlug/members"
          params={{ workspaceSlug }}
          activeProps={{ className: active }}
          className={base}
        >
          <Users className="size-4" />
          Members
        </Link>
        <Link
          to="/$workspaceSlug/settings"
          params={{ workspaceSlug }}
          activeProps={{ className: active }}
          className={base}
        >
          <Settings className="size-4" />
          Settings
        </Link>
      </nav>
      <Outlet />
    </div>
  )
}
