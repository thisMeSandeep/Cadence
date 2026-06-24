import { Link } from '@tanstack/react-router'
import { ArrowLeft, CalendarDays, Gauge } from 'lucide-react'
import type { SprintStatus } from '@cadence/types'
import { useProjectManage } from '../projects/team-queries'
import { useSprint } from './queries'
import { SprintProgress } from './sprint-progress'
import { Workload } from './workload'
import { RetroNotes } from './retro-notes'
import { Badge } from '../../components/ui/badge'
import { Skeleton } from '../../components/ui/skeleton'

const STATUS_LABELS: Record<SprintStatus, string> = {
  planned: 'Planned',
  active: 'Active',
  completed: 'Completed',
}
const STATUS_BADGE: Record<SprintStatus, 'default' | 'secondary' | 'outline'> = {
  active: 'default',
  planned: 'secondary',
  completed: 'outline',
}

function formatRange(start: string | null, end: string | null) {
  if (!start && !end) return null
  const fmt = (d: string) => new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  if (start && end) return `${fmt(start)} – ${fmt(end)}`
  return fmt((start ?? end)!)
}

export function SprintDetail({
  workspaceSlug,
  projectKey,
  sprintId,
}: {
  workspaceSlug: string
  projectKey: string
  sprintId: string
}) {
  const { project, canManage, isPending: projectPending } = useProjectManage(workspaceSlug, projectKey)
  const projectId = project?.id ?? ''
  const { data: sprint, isPending } = useSprint(projectId, sprintId)

  if (projectPending || isPending) return <Skeleton className="m-6 h-48" />
  if (!sprint) return <p className="p-6 text-sm text-muted-foreground">Sprint not found.</p>

  const range = formatRange(sprint.startDate, sprint.endDate)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <Link
        to="/$workspaceSlug/$projectKey/sprints"
        params={{ workspaceSlug, projectKey }}
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        All sprints
      </Link>

      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold">{sprint.name}</h1>
          <Badge variant={STATUS_BADGE[sprint.status]}>{STATUS_LABELS[sprint.status]}</Badge>
        </div>
        {sprint.goal && <p className="text-sm text-muted-foreground">{sprint.goal}</p>}
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          {range && (
            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-4" />
              {range}
            </span>
          )}
          {sprint.capacity != null && (
            <span className="flex items-center gap-1.5">
              <Gauge className="size-4" />
              {sprint.capacity} pts capacity
            </span>
          )}
        </div>
      </header>

      <SprintProgress projectId={projectId} sprintId={sprint.id} />
      <Workload projectId={projectId} sprintId={sprint.id} />
      <RetroNotes projectId={projectId} sprint={sprint} canManage={canManage} />
    </div>
  )
}
