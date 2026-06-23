import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useWorkspaces } from './queries'
import { CreateWorkspaceDialog } from './create-workspace-dialog'
import { EmptyState } from '../../components/empty-state'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'

export function WorkspacesHome() {
  const { data: workspaces, isPending } = useWorkspaces()

  if (isPending) {
    return (
      <div className="mx-auto grid max-w-3xl gap-3 p-6 sm:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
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
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Workspaces</h1>
        <CreateWorkspaceDialog>
          <Button variant="outline">
            <Plus data-icon="inline-start" />
            New workspace
          </Button>
        </CreateWorkspaceDialog>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {workspaces.map((w) => (
          <Link key={w.id} to="/$workspaceSlug" params={{ workspaceSlug: w.slug }}>
            <Card className="h-full transition-colors hover:border-primary">
              <CardHeader>
                <CardTitle>{w.name}</CardTitle>
                <CardDescription>
                  /{w.slug} · {w.role}
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
