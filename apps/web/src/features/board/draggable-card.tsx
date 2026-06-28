import { useRef } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { cn } from '../../lib/utils'
import type { Task } from '../tasks/hooks'
import { TaskCard, type TaskAssignee } from '../tasks/task-card'

export function DraggableCard({
  task,
  assignee,
  onOpen,
}: {
  task: Task
  assignee?: TaskAssignee
  onOpen?: () => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task.id })
  const start = useRef<{ x: number; y: number } | null>(null)

  return (
    <div
      ref={setNodeRef}
      className={cn('cursor-grab touch-none focus-visible:outline-none', isDragging && 'opacity-40')}
      {...attributes}
      {...listeners}
      onPointerDownCapture={(e) => {
        start.current = { x: e.clientX, y: e.clientY }
      }}
      onClick={(e) => {
        const s = start.current
        if (!s || Math.hypot(e.clientX - s.x, e.clientY - s.y) > 5) return
        onOpen?.()
      }}
    >
      <TaskCard task={task} assignee={assignee} />
    </div>
  )
}
