import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { ApiError } from '../../lib/api'
import {
  useSubTasks,
  useAddSubTask,
  useToggleSubTask,
  useDeleteSubTask,
  type SubTask,
} from './subtask-hooks'
import { Checkbox } from '../../components/ui/checkbox'
import { Input } from '../../components/ui/input'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'

const fail = (e: unknown, what: string) =>
  toast.error(e instanceof ApiError ? e.message : `Could not ${what}`)

export function SubTasks({ projectId, taskId }: { projectId: string; taskId: string }) {
  const { data: subtasks, isPending } = useSubTasks(projectId, taskId)
  const add = useAddSubTask(projectId, taskId)
  const [title, setTitle] = useState('')

  const done = subtasks?.filter((s) => s.isDone).length ?? 0
  const total = subtasks?.length ?? 0

  function onAdd() {
    const value = title.trim()
    if (!value) return
    setTitle('')
    add.mutate(value, { onError: (e) => fail(e, 'add the sub-task') })
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-medium">Sub-tasks</h2>
        {total > 0 && (
          <span className="text-xs text-muted-foreground">
            {done}/{total} done
          </span>
        )}
      </div>

      {isPending ? (
        <Skeleton className="h-10" />
      ) : (
        <ul className="flex flex-col">
          {subtasks?.map((subtask) => (
            <SubTaskRow key={subtask.id} projectId={projectId} taskId={taskId} subtask={subtask} />
          ))}
        </ul>
      )}

      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          onAdd()
        }}
      >
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a sub-task"
          className="h-9"
        />
        <Button type="submit" size="sm" variant="secondary" disabled={!title.trim()}>
          <Plus data-icon="inline-start" />
          Add
        </Button>
      </form>
    </section>
  )
}

function SubTaskRow({
  projectId,
  taskId,
  subtask,
}: {
  projectId: string
  taskId: string
  subtask: SubTask
}) {
  const toggle = useToggleSubTask(projectId, taskId)
  const remove = useDeleteSubTask(projectId, taskId)

  return (
    <li className="group flex items-center gap-2 rounded-md py-1.5 pl-1 pr-1 hover:bg-muted/50">
      <Checkbox
        checked={subtask.isDone}
        onCheckedChange={(checked) =>
          toggle.mutate(
            { subTaskId: subtask.id, isDone: checked === true },
            { onError: (e) => fail(e, 'update the sub-task') },
          )
        }
      />
      <span
        className={
          subtask.isDone ? 'flex-1 text-sm text-muted-foreground line-through' : 'flex-1 text-sm'
        }
      >
        {subtask.title}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-7 opacity-0 group-hover:opacity-100"
        aria-label="Delete sub-task"
        onClick={() => remove.mutate(subtask.id, { onError: (e) => fail(e, 'delete the sub-task') })}
      >
        <X className="size-4" />
      </Button>
    </li>
  )
}
