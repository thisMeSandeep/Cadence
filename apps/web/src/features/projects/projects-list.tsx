import { Link } from '@tanstack/react-router'
import { Icon } from '@iconify/react'
import { ArrowUpRight, FolderKanban, Plus } from 'lucide-react'
import { useWorkspaces } from '../workspaces/queries'
import { useProjects } from './queries'
import { CreateProjectDialog } from './create-project-dialog'
import { projectIconName } from './project-icons'
import noProjectArt from '../../assets/empty-state/no-project-empty-state.png'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import { timeAgo } from '../../lib/time'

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
    // The illustration already carries the "No projects in this workspace." copy,
    // so we don't repeat it as a heading — just the artwork and the call to action.
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-5xl flex-col items-center justify-center gap-6 p-6 text-center">
        <img
          src={noProjectArt}
          alt="No projects in this workspace"
          className="w-72 max-w-full"
        />
        <CreateProjectDialog workspaceSlug={ws.slug} workspaceId={ws.id}>
          <Button>
            <Plus data-icon="inline-start" />
            Create project
          </Button>
        </CreateProjectDialog>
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
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                    <Icon icon={projectIconName(p.icon)} className="size-6" />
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
