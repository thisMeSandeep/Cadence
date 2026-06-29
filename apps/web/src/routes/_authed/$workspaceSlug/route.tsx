import {
  Link,
  Outlet,
  createFileRoute,
  useMatchRoute,
  useParams,
} from '@tanstack/react-router'
import { FolderKanban, Settings, Users } from 'lucide-react'
import { cn } from '../../../lib/utils'

export const Route = createFileRoute('/_authed/$workspaceSlug')({ component: Layout })

const TABS = [
  { to: '/$workspaceSlug', label: 'Projects', icon: FolderKanban, exact: true },
  { to: '/$workspaceSlug/members', label: 'Members', icon: Users, exact: false },
  { to: '/$workspaceSlug/settings', label: 'Settings', icon: Settings, exact: false },
] as const

function Layout() {
  const { workspaceSlug } = Route.useParams()
  // The Projects/Members/Settings tabs are workspace-scoped. Inside a project
  // (projectKey present) the project route renders its own header + tabs, so
  // showing this bar too is redundant and confusing — render only the outlet.
  const { projectKey } = useParams({ strict: false })
  const matchRoute = useMatchRoute()
  if (projectKey) return <Outlet />

  return (
    <div>
      <nav className="flex items-center gap-5 border-b px-6">
        {TABS.map(({ to, label, icon: Icon, exact }) => {
          // Resolve active state ourselves (rather than via activeProps) so the
          // active classes win deterministically through cn/tailwind-merge — exact
          // for Projects so it isn't lit while on Members/Settings.
          const isActive = !!matchRoute({ to, params: { workspaceSlug }, fuzzy: !exact })
          return (
            <Link
              key={to}
              to={to}
              params={{ workspaceSlug }}
              className={cn(
                '-mb-px flex items-center gap-1.5 border-b-2 border-transparent py-3 text-sm text-muted-foreground transition-colors hover:text-foreground',
                isActive && 'border-primary font-medium text-foreground',
              )}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          )
        })}
      </nav>
      <Outlet />
    </div>
  )
}
