import { CheckSquare, TriangleAlert } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { Task } from './hooks'
import { PriorityBadge, SizeBadge } from './badges'
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar'
import { Badge } from '../../components/ui/badge'

export type TaskAssignee = { name: string; image: string | null }

function initials(value: string) {
  const parts = value.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return value.slice(0, 2).toUpperCase()
}

// Pure presentational: the parent resolves `assignee` from project members and
// owns any click/drag behavior. No data fetching here.
export function TaskCard({
  task,
  assignee,
  className,
  ...props
}: { task: Task; assignee?: TaskAssignee } & React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-lg border bg-card p-3 text-card-foreground shadow-xs',
        className,
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">{task.title}</p>
        {assignee && (
          <Avatar className="size-6 shrink-0">
            {assignee.image && <AvatarImage src={assignee.image} alt="" />}
            <AvatarFallback className="text-[10px]">{initials(assignee.name)}</AvatarFallback>
          </Avatar>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <PriorityBadge priority={task.priority} />
        {task.size && <SizeBadge size={task.size} />}
        {task.isBlocked && (
          <Badge variant="destructive" className="gap-1">
            <TriangleAlert className="size-3" />
            Blocked
          </Badge>
        )}
        {(task.subTaskTotal ?? 0) > 0 && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <CheckSquare className="size-3" />
            {task.subTaskDone ?? 0}/{task.subTaskTotal}
          </span>
        )}
      </div>
    </div>
  )
}
