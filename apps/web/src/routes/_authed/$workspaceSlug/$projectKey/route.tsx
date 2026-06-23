import { Link, Outlet, createFileRoute } from '@tanstack/react-router'
import { useResolvedProject } from '../../../../features/projects/queries'
import { Skeleton } from '../../../../components/ui/skeleton'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey')({ component: Layout })

const TABS = [
  { to: '/$workspaceSlug/$projectKey/board', label: 'Board' },
  { to: '/$workspaceSlug/$projectKey/list', label: 'List' },
  { to: '/$workspaceSlug/$projectKey/backlog', label: 'Backlog' },
  { to: '/$workspaceSlug/$projectKey/sprints', label: 'Sprints' },
  { to: '/$workspaceSlug/$projectKey/team', label: 'Team' },
] as const

const tabBase =
  'border-b-2 border-transparent pb-2 text-sm text-muted-foreground transition-colors hover:text-foreground'
const tabActive = 'border-b-2 border-primary pb-2 text-sm font-medium text-foreground'

function Layout() {
  const { workspaceSlug, projectKey } = Route.useParams()
  const { project, isPending } = useResolvedProject(workspaceSlug, projectKey)

  if (isPending) {
    return <Skeleton className="m-6 h-40" />
  }
  if (!project) {
    return <p className="p-6 text-sm text-muted-foreground">Project not found.</p>
  }

  return (
    <div>
      <div className="flex flex-col gap-3 border-b px-6 pt-5">
        <div className="flex items-baseline gap-2">
          <h1 className="text-lg font-semibold">{project.name}</h1>
          <span className="text-xs text-muted-foreground">{project.key}</span>
        </div>
        <nav className="flex items-center gap-5">
          {TABS.map((tab) => (
            <Link
              key={tab.to}
              to={tab.to}
              params={{ workspaceSlug, projectKey }}
              className={tabBase}
              activeProps={{ className: tabActive }}
            >
              {tab.label}
            </Link>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  )
}
