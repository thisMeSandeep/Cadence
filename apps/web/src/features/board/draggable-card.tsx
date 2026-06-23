import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { cn } from '../../lib/utils'
import type { Task } from '../tasks/hooks'
import { TaskCard, type TaskAssignee } from '../tasks/task-card'

export function DraggableCard({ task, assignee }: { task: Task; assignee?: TaskAssignee }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn('cursor-grab touch-none focus-visible:outline-none', isDragging && 'opacity-40')}
      {...attributes}
      {...listeners}
    >
      <TaskCard task={task} assignee={assignee} />
    </div>
  )
}
