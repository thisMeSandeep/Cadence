import { useDroppable } from '@dnd-kit/core'
import type { TaskStatus } from '@cadence/types'
import { cn } from '../../lib/utils'
import type { Task } from '../tasks/hooks'
import type { TaskAssignee } from '../tasks/task-card'
import { DraggableCard } from './draggable-card'

export function BoardColumn({
  status,
  label,
  tasks,
  assignees,
  onOpenTask,
}: {
  status: TaskStatus
  label: string
  tasks: Task[]
  assignees: Map<string, TaskAssignee>
  onOpenTask: (taskId: string) => void
}) {
  // The column is the drop target; its id is the status a dropped task moves to.
  const { setNodeRef, isOver } = useDroppable({ id: status })

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex w-72 shrink-0 flex-col gap-3 rounded-lg p-1 transition-colors',
        isOver && 'bg-muted/60',
      )}
    >
      <div className="flex items-center gap-2 px-1">
        <h3 className="text-sm font-medium">{label}</h3>
        <span className="text-xs text-muted-foreground">{tasks.length}</span>
      </div>
      <div className="flex min-h-16 flex-col gap-2">
        {tasks.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
            No tasks
          </p>
        ) : (
          tasks.map((task) => (
            <DraggableCard
              key={task.id}
              task={task}
              assignee={task.assigneeId ? assignees.get(task.assigneeId) : undefined}
              onOpen={() => onOpenTask(task.id)}
            />
          ))
        )}
      </div>
    </div>
  )
}
