import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useWorkspaces } from '../workspaces/queries'
import { useProjects } from './queries'
import { CreateProjectDialog } from './create-project-dialog'
import { EmptyState } from '../../components/empty-state'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'

export function ProjectsList({ workspaceSlug }: { workspaceSlug: string }) {
  const { data: workspaces, isPending: wsPending } = useWorkspaces()
  const ws = workspaces?.find((w) => w.slug === workspaceSlug)
  const { data: projects, isPending: projectsPending } = useProjects(ws?.id ?? '')

  if (wsPending) {
    return <Skeleton className="m-6 h-40" />
  }
  if (!ws) {
    return <p className="p-6 text-sm text-muted-foreground">Workspace not found.</p>
  }

  if (projectsPending) {
    return (
      <div className="mx-auto grid max-w-4xl gap-3 p-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    )
  }

  if (!projects?.length) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-4xl items-stretch p-6">
        <EmptyState
          variant="no-data"
          title="No projects yet"
          description="Create a project to start planning sprints and tasks."
          action={
            <CreateProjectDialog workspaceSlug={ws.slug} workspaceId={ws.id}>
              <Button>
                <Plus data-icon="inline-start" />
                Create project
              </Button>
            </CreateProjectDialog>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Projects</h1>
        <CreateProjectDialog workspaceSlug={ws.slug} workspaceId={ws.id}>
          <Button variant="outline">
            <Plus data-icon="inline-start" />
            New project
          </Button>
        </CreateProjectDialog>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <Link
            key={p.id}
            to="/$workspaceSlug/$projectKey/board"
            params={{ workspaceSlug: ws.slug, projectKey: p.key }}
          >
            <Card className="h-full transition-colors hover:border-primary">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <span className="truncate">{p.name}</span>
                  <span className="text-xs font-normal text-muted-foreground">{p.key}</span>
                </CardTitle>
                {p.description && (
                  <CardDescription className="line-clamp-2">{p.description}</CardDescription>
                )}
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
