import { Link, Outlet, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/$workspaceSlug')({ component: Layout })

const base = 'text-sm text-muted-foreground transition-colors hover:text-foreground'
const active = 'text-sm font-medium text-foreground'

function Layout() {
  const { workspaceSlug } = Route.useParams()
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
          Projects
        </Link>
        <Link
          to="/$workspaceSlug/members"
          params={{ workspaceSlug }}
          activeProps={{ className: active }}
          className={base}
        >
          Members
        </Link>
        <Link
          to="/$workspaceSlug/settings"
          params={{ workspaceSlug }}
          activeProps={{ className: active }}
          className={base}
        >
          Settings
        </Link>
      </nav>
      <Outlet />
    </div>
  )
}
