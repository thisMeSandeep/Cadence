import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Check, ChevronsUpDown, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { RELATION_TYPES } from '@cadence/types'
import { ApiError } from '../../lib/api'
import { cn } from '../../lib/utils'
import { useTasks, type Task } from './hooks'
import { StatusBadge } from './badges'
import {
  useRelations,
  useAddRelation,
  useDeleteRelation,
  type ReadRelationType,
} from './relation-hooks'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from '../../components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select'

// The selectable add types: the three stored types plus the derived inverse, in a
// natural reading order. "blocked_by" is created as "blocks" on the other task.
const ADD_TYPES: ReadRelationType[] = ['blocks', 'blocked_by', ...RELATION_TYPES.filter((t) => t !== 'blocks')]

const TYPE_LABELS: Record<ReadRelationType, string> = {
  blocks: 'Blocks',
  blocked_by: 'Blocked by',
  relates_to: 'Relates to',
  duplicates: 'Duplicates',
}
// Group headers render in this order.
const GROUP_ORDER: ReadRelationType[] = ['blocks', 'blocked_by', 'relates_to', 'duplicates']

export function Relations({
  projectId,
  taskId,
  workspaceSlug,
  projectKey,
}: {
  projectId: string
  taskId: string
  workspaceSlug: string
  projectKey: string
}) {
  const { data: relations, isPending } = useRelations(projectId, taskId)
  const { data: tasks } = useTasks(projectId)
  const add = useAddRelation(projectId, taskId)
  const del = useDeleteRelation(projectId, taskId)

  const [type, setType] = useState<ReadRelationType>('blocks')
  const [targetId, setTargetId] = useState<string | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)

  const taskById = useMemo(() => new Map((tasks ?? []).map((t) => [t.id, t])), [tasks])
  // Self-relation is prevented in the UI (and guarded by the API).
  const candidates = useMemo(() => (tasks ?? []).filter((t) => t.id !== taskId), [tasks, taskId])

  const grouped = useMemo(() => {
    const map = new Map<ReadRelationType, typeof relations>()
    for (const r of relations ?? []) {
      const list = map.get(r.type) ?? []
      list.push(r)
      map.set(r.type, list)
    }
    return map
  }, [relations])

  function submit() {
    if (!targetId) return
    add.mutate(
      { type, targetTaskId: targetId },
      {
        onSuccess: () => setTargetId(null),
        onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not add relation'),
      },
    )
  }

  const selectedTask = targetId ? taskById.get(targetId) : undefined

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-medium">Relations</h2>

      {isPending ? (
        <Skeleton className="h-12" />
      ) : (relations?.length ?? 0) === 0 ? (
        <p className="text-sm text-muted-foreground">No linked tasks.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {GROUP_ORDER.filter((t) => grouped.has(t)).map((groupType) => (
            <div key={groupType} className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">{TYPE_LABELS[groupType]}</span>
              {grouped.get(groupType)!.map((r) => {
                const related = taskById.get(r.relatedTaskId)
                return (
                  <div key={r.id} className="flex items-center gap-2 rounded-lg border p-2">
                    {related ? (
                      <Link
                        to="/$workspaceSlug/$projectKey/tasks/$taskId"
                        params={{ workspaceSlug, projectKey, taskId: related.id }}
                        className="truncate text-sm hover:underline"
                      >
                        {related.title}
                      </Link>
                    ) : (
                      <span className="truncate text-sm text-muted-foreground">Unknown task</span>
                    )}
                    {related && <StatusBadge status={related.status} />}
                    <div className="flex-1" />
                    <button
                      type="button"
                      aria-label="Remove relation"
                      className="text-muted-foreground hover:text-destructive"
                      onClick={() =>
                        del.mutate(r.id, {
                          onError: (e) =>
                            toast.error(e instanceof ApiError ? e.message : 'Could not remove relation'),
                        })
                      }
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Select value={type} onValueChange={(v) => setType(v as ReadRelationType)}>
          <SelectTrigger size="sm" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ADD_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {TYPE_LABELS[t]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              role="combobox"
              aria-expanded={pickerOpen}
              className="flex-1 justify-between font-normal"
            >
              <span className="truncate">{selectedTask ? selectedTask.title : 'Select a task…'}</span>
              <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
            <Command>
              <CommandInput placeholder="Search tasks…" />
              <CommandList>
                <CommandEmpty>No tasks found.</CommandEmpty>
                {candidates.map((t: Task) => (
                  <CommandItem
                    key={t.id}
                    value={t.title}
                    onSelect={() => {
                      setTargetId(t.id)
                      setPickerOpen(false)
                    }}
                  >
                    <Check className={cn('size-4', targetId === t.id ? 'opacity-100' : 'opacity-0')} />
                    <span className="truncate">{t.title}</span>
                  </CommandItem>
                ))}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        <Button size="sm" disabled={!targetId || add.isPending} onClick={submit}>
          <Plus data-icon="inline-start" />
          Add
        </Button>
      </div>
    </section>
  )
}
