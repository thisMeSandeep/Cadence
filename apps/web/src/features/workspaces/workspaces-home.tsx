import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Plus } from 'lucide-react'
import { useWorkspaces } from './queries'
import { CreateWorkspaceDialog } from './create-workspace-dialog'
import { EmptyState } from '../../components/empty-state'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import { Badge } from '../../components/ui/badge'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import { accentClass, monogram } from '../../lib/accent'
import { cn } from '../../lib/utils'

export function WorkspacesHome() {
  const { data: workspaces, isPending } = useWorkspaces()

  if (isPending) {
    return (
      <div className="mx-auto grid max-w-3xl gap-4 p-6 sm:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-28" />
        ))}
      </div>
    )
  }

  if (!workspaces?.length) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-3xl items-stretch p-6">
        <EmptyState
          variant="no-data"
          title="Create your first workspace"
          description="Workspaces hold your team's projects, sprints, and tasks."
          action={
            <CreateWorkspaceDialog>
              <Button>
                <Plus data-icon="inline-start" />
                Create workspace
              </Button>
            </CreateWorkspaceDialog>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Workspaces</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {workspaces.length} {workspaces.length === 1 ? 'workspace' : 'workspaces'}
          </p>
        </div>
        <CreateWorkspaceDialog>
          <Button variant="outline">
            <Plus data-icon="inline-start" />
            New workspace
          </Button>
        </CreateWorkspaceDialog>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {workspaces.map((w) => (
          <Link
            key={w.id}
            to="/$workspaceSlug"
            params={{ workspaceSlug: w.slug }}
            className="group block"
          >
            <Card className="h-full transition-[transform,box-shadow] [transition-duration:var(--duration-base)] hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/40">
              <CardHeader>
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-semibold',
                      accentClass(w.slug),
                    )}
                  >
                    {monogram(w.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <CardTitle className="truncate">{w.name}</CardTitle>
                    <span className="mt-1 inline-block font-mono text-[11px] text-muted-foreground">
                      /{w.slug}
                    </span>
                  </div>
                  <ArrowUpRight className="size-4 shrink-0 -translate-y-0.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
                {w.description && (
                  <CardDescription className="mt-3 line-clamp-2">
                    {w.description}
                  </CardDescription>
                )}
              </CardHeader>
              <CardFooter>
                <Badge variant="secondary" className="font-normal capitalize">
                  {w.role}
                </Badge>
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
