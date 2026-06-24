import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { TaskStatus } from '@cadence/types'
import { timeAgo } from '../../lib/time'
import { cn } from '../../lib/utils'
import { useProjectMembers } from '../projects/team-queries'
import { useActivity, type Activity } from './activity-hooks'
import { Avatar, AvatarFallback } from '../../components/ui/avatar'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible'
import { initials } from './mention-input'

// How many entries to reveal per "Show more".
const PAGE = 5

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  todo: 'To do',
  in_progress: 'In progress',
  in_review: 'In review',
  done: 'Done',
}

const statusLabel = (v: unknown) => STATUS_LABELS[v as TaskStatus] ?? String(v)
const cap = (v: unknown) => {
  const s = String(v ?? '')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Turn one activity row into a human sentence (the part after the actor's name).
// `name` resolves a user id to a display name; ids the backend stored become names.
function describe(entry: Activity, name: (id: unknown) => string): string {
  const d = entry.data ?? {}
  switch (entry.type) {
    case 'created':
      return 'created this task'
    case 'renamed':
      return d.to ? `renamed it to “${d.to}”` : 'renamed this task'
    case 'status_changed':
      return `moved it from ${statusLabel(d.from)} to ${statusLabel(d.to)}`
    case 'assignee_changed':
      if (!d.from) return `assigned ${name(d.to)}`
      if (!d.to) return `unassigned ${name(d.from)}`
      return `reassigned it from ${name(d.from)} to ${name(d.to)}`
    case 'priority_changed':
      return `changed priority from ${cap(d.from)} to ${cap(d.to)}`
    case 'size_changed':
      if (!d.from) return `set the size to ${d.to}`
      if (!d.to) return 'cleared the size'
      return `changed the size from ${d.from} to ${d.to}`
    case 'due_date_changed':
      if (!d.to) return 'cleared the due date'
      return `set the due date to ${d.to}`
    case 'blocked':
      return d.note ? `marked it blocked: “${d.note}”` : 'marked it blocked'
    case 'unblocked':
      return 'marked it unblocked'
    case 'sprint_changed':
      return d.to ? 'moved it to a sprint' : 'moved it to the backlog'
    default:
      return entry.type.replace(/_/g, ' ')
  }
}

export function ActivityFeed({ projectId, taskId }: { projectId: string; taskId: string }) {
  const { data: members } = useProjectMembers(projectId)
  const { data: entries, isPending } = useActivity(projectId, taskId)

  const [open, setOpen] = useState(false)
  const [visible, setVisible] = useState(PAGE)

  const nameById = useMemo(() => new Map((members ?? []).map((m) => [m.userId, m.name])), [members])
  const name = (id: unknown) => (typeof id === 'string' && nameById.get(id)) || 'someone'

  if (isPending) return <Skeleton className="h-10" />

  const total = entries?.length ?? 0
  const shown = entries?.slice(0, visible) ?? []

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col gap-3">
      <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium">
        Activity
        <span className="text-xs font-normal text-muted-foreground">{total}</span>
        <ChevronDown
          className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-180')}
        />
      </CollapsibleTrigger>

      <CollapsibleContent className="flex flex-col gap-3">
        {total === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {shown.map((entry) => {
                const actor = entry.actorId ? name(entry.actorId) : 'Someone'
                return (
                  <li key={entry.id} className="flex items-start gap-2 text-sm">
                    <Avatar className="size-6 shrink-0">
                      <AvatarFallback className="text-[9px]">{initials(actor)}</AvatarFallback>
                    </Avatar>
                    <p className="text-muted-foreground">
                      <span className="font-medium text-foreground">{actor}</span>{' '}
                      {describe(entry, name)}
                      <span className="ml-1 text-xs">· {timeAgo(entry.createdAt)}</span>
                    </p>
                  </li>
                )
              })}
            </ul>
            {visible < total && (
              <Button
                variant="ghost"
                size="sm"
                className="self-start"
                onClick={() => setVisible((v) => v + PAGE)}
              >
                Show more ({total - visible})
              </Button>
            )}
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}
