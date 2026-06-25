import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  AlarmClock,
  Ban,
  Hourglass,
  Link2,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  UserX,
  type LucideIcon,
} from 'lucide-react'
import type { ProjectRisks, RiskFlag } from '@cadence/types'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'
import { useResolvedProject } from '../projects/queries'
import { Badge } from '../../components/ui/badge'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'

// The risk spotter runs deterministically on the server, so we POST to compute it
// and treat the result as a cached read. It works without AI — `summary` is just
// null when no key is configured.
function useProjectRisks(projectId: string) {
  return useQuery({
    queryKey: qk.project(projectId).risks,
    queryFn: () => apiFetch<ProjectRisks>(`/ai/projects/${projectId}/risks`, { method: 'POST' }),
    enabled: Boolean(projectId),
  })
}

// The reason strings are prefixed by computeRisks; we group flags by that prefix so
// one task can surface under several kinds (e.g. overdue *and* blocked).
const KINDS: { id: string; label: string; icon: LucideIcon; match: (reason: string) => boolean }[] = [
  { id: 'overdue', label: 'Overdue', icon: AlarmClock, match: (r) => r.startsWith('Overdue') },
  { id: 'unassigned', label: 'Unassigned', icon: UserX, match: (r) => r.startsWith('Unassigned') },
  { id: 'blocked', label: 'Blocked', icon: Ban, match: (r) => r.startsWith('Blocked') },
  { id: 'stuck', label: 'Stuck', icon: Hourglass, match: (r) => r.startsWith('Stuck') },
]

type Entry = { taskId: string; title: string; detail: string }

function groupByKind(flags: RiskFlag[]) {
  return KINDS.map((kind) => {
    const entries: Entry[] = []
    for (const flag of flags) {
      for (const reason of flag.reasons) {
        if (kind.match(reason)) entries.push({ taskId: flag.taskId, title: flag.title, detail: reason })
      }
    }
    return { ...kind, entries }
  }).filter((g) => g.entries.length > 0)
}

export function RisksPanel({
  workspaceSlug,
  projectKey,
}: {
  workspaceSlug: string
  projectKey: string
}) {
  const { project, isPending: projectPending } = useResolvedProject(workspaceSlug, projectKey)
  const projectId = project?.id ?? ''
  const { data, isPending } = useProjectRisks(projectId)

  if (projectPending || isPending) {
    return <Skeleton className="m-6 h-64" />
  }
  if (!project || !data) {
    return <p className="p-6 text-sm text-muted-foreground">Project not found.</p>
  }

  const groups = groupByKind(data.risks)
  const flaggedTasks = data.risks.length
  const healthy = data.risks.length === 0 && data.conflicts.length === 0

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <TriangleAlert className="size-5 text-primary" />
          Risks
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {healthy
            ? 'No risks or dependency conflicts detected.'
            : `${flaggedTasks} ${flaggedTasks === 1 ? 'task' : 'tasks'} flagged${
                data.conflicts.length ? `, ${data.conflicts.length} dependency conflict${data.conflicts.length === 1 ? '' : 's'}` : ''
              }.`}
        </p>
      </div>

      {data.summary && (
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4 text-primary" />
              AI briefing
            </CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-foreground">
              {data.summary}
            </pre>
          </CardContent>
        </Card>
      )}

      {healthy && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <ShieldCheck className="size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Everything looks healthy — no overdue, unassigned, blocked, or stuck tasks.
            </p>
          </CardContent>
        </Card>
      )}

      {data.conflicts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Link2 className="size-4 text-muted-foreground" />
              Dependency conflicts
            </CardTitle>
            <CardDescription>
              A task is committed to a sprint while its blocker is still in the backlog.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {data.conflicts.map((c) => (
                <li
                  key={`${c.taskId}-${c.blockerTaskId}`}
                  className="rounded-md border p-3 text-sm"
                >
                  <Link
                    to="/$workspaceSlug/$projectKey/board"
                    params={{ workspaceSlug, projectKey }}
                    search={{ task: c.taskId }}
                    className="font-medium hover:underline"
                  >
                    {c.title}
                  </Link>{' '}
                  is in a sprint, but its blocker{' '}
                  <Link
                    to="/$workspaceSlug/$projectKey/board"
                    params={{ workspaceSlug, projectKey }}
                    search={{ task: c.blockerTaskId }}
                    className="font-medium hover:underline"
                  >
                    {c.blockerTitle}
                  </Link>{' '}
                  is still in the backlog and not done.
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {groups.map((group) => (
        <Card key={group.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <group.icon className="size-4 text-muted-foreground" />
              {group.label}
              <Badge variant="secondary">{group.entries.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-2">
              {group.entries.map((entry, i) => (
                <li
                  key={`${entry.taskId}-${i}`}
                  className="flex items-center justify-between gap-3 rounded-md border p-3"
                >
                  <Link
                    to="/$workspaceSlug/$projectKey/board"
                    params={{ workspaceSlug, projectKey }}
                    search={{ task: entry.taskId }}
                    className="min-w-0 truncate text-sm font-medium hover:underline"
                  >
                    {entry.title}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground">{entry.detail}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
