import type { Task } from '../tasks/hooks'
import { TaskCard, type TaskAssignee } from '../tasks/task-card'

export function BoardColumn({
  label,
  tasks,
  assignees,
}: {
  label: string
  tasks: Task[]
  assignees: Map<string, TaskAssignee>
}) {
  return (
    <div className="flex w-72 shrink-0 flex-col gap-3">
      <div className="flex items-center gap-2 px-1">
        <h3 className="text-sm font-medium">{label}</h3>
        <span className="text-xs text-muted-foreground">{tasks.length}</span>
      </div>
      <div className="flex flex-col gap-2">
        {tasks.length === 0 ? (
          <p className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
            No tasks
          </p>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              assignee={task.assigneeId ? assignees.get(task.assigneeId) : undefined}
            />
          ))
        )}
      </div>
    </div>
  )
}
