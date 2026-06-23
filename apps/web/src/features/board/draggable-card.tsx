import { useRef } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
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
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id })
  const start = useRef<{ x: number; y: number } | null>(null)

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={cn('cursor-grab touch-none focus-visible:outline-none', isDragging && 'opacity-40')}
      {...attributes}
      {...listeners}
      // Capture the pointer-down without disturbing dnd's own listeners, so a
      // (near-)stationary click opens the task while a real drag moves it.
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
