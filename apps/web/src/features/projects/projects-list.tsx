import { Link } from '@tanstack/react-router'
import { ArrowUpRight, FolderKanban, Plus } from 'lucide-react'
import { useWorkspaces } from '../workspaces/queries'
import { useProjects } from './queries'
import { CreateProjectDialog } from './create-project-dialog'
import { EmptyState } from '../../components/empty-state'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import { accentClass, monogram } from '../../lib/accent'
import { timeAgo } from '../../lib/time'
import { cn } from '../../lib/utils'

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
      <div className="mx-auto grid max-w-5xl gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-40" />
        ))}
      </div>
    )
  }

  if (!projects?.length) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-5xl items-stretch p-6">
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
    <div className="mx-auto max-w-5xl p-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {projects.length} {projects.length === 1 ? 'project' : 'projects'} in{' '}
            {ws.name}
          </p>
        </div>
        <CreateProjectDialog workspaceSlug={ws.slug} workspaceId={ws.id}>
          <Button>
            <Plus data-icon="inline-start" />
            New project
          </Button>
        </CreateProjectDialog>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <Link
            key={p.id}
            to="/$workspaceSlug/$projectKey/board"
            params={{ workspaceSlug: ws.slug, projectKey: p.key }}
            className="group block"
          >
            <Card className="h-full transition-[transform,box-shadow] [transition-duration:var(--duration-base)] hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/40">
              <CardHeader>
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-semibold',
                      accentClass(p.key),
                    )}
                  >
                    {monogram(p.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="truncate">{p.name}</CardTitle>
                    <span className="mt-1 inline-block rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                      {p.key}
                    </span>
                  </div>
                  <ArrowUpRight className="size-4 shrink-0 -translate-y-0.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                <CardDescription className="mt-3 line-clamp-2 min-h-[2.5rem]">
                  {p.description || 'No description yet.'}
                </CardDescription>
              </CardHeader>
              <CardFooter className="gap-1.5 text-xs text-muted-foreground">
                <FolderKanban className="size-3.5" />
                Created {timeAgo(p.createdAt)}
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
