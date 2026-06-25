import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { toast } from 'sonner'
import { FileText, X } from 'lucide-react'
import type { UpdateTaskInput } from '@cadence/types'
import { ApiError } from '../../lib/api'
import { useResolvedProject } from '../projects/queries'
import { useProjectMembers } from '../projects/team-queries'
import { useTask, useUpdateTask } from './hooks'
import { TaskDetailBody } from './task-detail'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Skeleton } from '../../components/ui/skeleton'

// A right-side, motion-animated drawer that peeks a task over the board/list it
// was opened from. Driven by the `task` search param at the project route, so it's
// shareable, survives reload, and the back button closes it. Mounted only while a
// task id is present, so its data hooks run only when open.
export function TaskDrawer({
  workspaceSlug,
  projectKey,
  taskId,
  onClose,
}: {
  workspaceSlug: string
  projectKey: string
  taskId: string | undefined
  onClose: () => void
}) {
  return (
    <AnimatePresence>
      {taskId && (
        <DrawerPanel
          key={taskId}
          workspaceSlug={workspaceSlug}
          projectKey={projectKey}
          taskId={taskId}
          onClose={onClose}
        />
      )}
    </AnimatePresence>
  )
}

function DrawerPanel({
  workspaceSlug,
  projectKey,
  taskId,
  onClose,
}: {
  workspaceSlug: string
  projectKey: string
  taskId: string
  onClose: () => void
}) {
  const reduced = useReducedMotion()
  const { project, isPending: projectPending } = useResolvedProject(workspaceSlug, projectKey)
  const projectId = project?.id ?? ''
  const { data: members } = useProjectMembers(projectId)
  const { data: task, isPending } = useTask(projectId, taskId)
  const update = useUpdateTask(projectId)

  const [title, setTitle] = useState('')
  const [seededId, setSeededId] = useState<string | null>(null)
  if (task && seededId !== task.id) {
    setTitle(task.title)
    setSeededId(task.id)
  }

  // Close on Escape, and lock body scroll while the drawer is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  function patch(patch: UpdateTaskInput, label: string) {
    update.mutate(
      { taskId, patch },
      { onError: (e) => toast.error(e instanceof ApiError ? e.message : `Could not update ${label}`) },
    )
  }

  const loading = projectPending || isPending

  return createPortal(
    <div className="fixed inset-0 z-50">
      <motion.div
        className="absolute inset-0 bg-foreground/30 backdrop-blur-[1px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0 : 0.2 }}
        onClick={onClose}
        aria-hidden
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={task ? task.title : 'Task'}
        className="absolute inset-y-0 right-0 flex w-full max-w-2xl flex-col bg-background shadow-2xl"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 40 }}
      >
        <header className="flex items-start gap-3 border-b px-5 py-4">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FileText className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            {loading || !task ? (
              <Skeleton className="h-7 w-2/3" />
            ) : (
              <>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={() =>
                    title.trim() && title !== task.title && patch({ title: title.trim() }, 'title')
                  }
                  aria-label="Task title"
                  className="h-auto border-0 px-0 text-lg font-semibold shadow-none focus-visible:ring-0"
                />
                <p className="px-0 text-xs text-muted-foreground">
                  Created {createdLabel(task.createdAt)}
                </p>
              </>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-muted-foreground"
            onClick={onClose}
            aria-label="Close"
          >
            <X />
          </Button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          {loading || !task ? (
            <Skeleton className="h-96" />
          ) : (
            <TaskDetailBody
              projectId={projectId}
              task={task}
              members={members}
              patch={patch}
            />
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t px-5 py-3">
          <span className="mr-auto text-xs text-muted-foreground">Changes save automatically</span>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </footer>
      </motion.div>
    </div>,
    document.body,
  )
}

// "today at 10:32 AM" / "on Jun 12 at 10:32 AM" — concise, locale-formatted.
function createdLabel(iso: string) {
  const d = new Date(iso)
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  const today = new Date()
  const sameDay = d.toDateString() === today.toDateString()
  if (sameDay) return `today at ${time}`
  const date = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  return `on ${date} at ${time}`
}
