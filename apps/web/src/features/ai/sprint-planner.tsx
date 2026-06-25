import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Sparkles, Plus } from 'lucide-react'
import type { SprintPlanSuggestion } from '@cadence/types'
import { ApiError, apiFetch } from '../../lib/api'
import { useAIStatus } from './use-ai-status'
import { useBacklog, useMoveTaskToSprint } from '../backlog/hooks'
import { PriorityBadge, SizeBadge } from '../tasks/badges'
import { Button } from '../../components/ui/button'
import { Textarea } from '../../components/ui/textarea'
import { Checkbox } from '../../components/ui/checkbox'
import { Spinner } from '../../components/ui/spinner'
import { Field, FieldLabel } from '../../components/ui/field'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'

// AI sprint planner: from a sprint goal, suggest backlog tasks to pull in (within
// the sprint's remaining capacity — the server trims to fit). The user picks which
// suggestions to actually assign; nothing is committed until they confirm. Hidden
// when AI is unconfigured.
export function SprintPlanner({
  projectId,
  sprintId,
}: {
  projectId: string
  sprintId: string
}) {
  const { configured } = useAIStatus()
  const { data: backlog } = useBacklog(projectId)
  const move = useMoveTaskToSprint(projectId)

  const [goal, setGoal] = useState('')
  const [suggestion, setSuggestion] = useState<SprintPlanSuggestion | null>(null)
  // Which suggested task ids the user has ticked to assign (default: all).
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const plan = useMutation({
    mutationFn: (value: string) =>
      apiFetch<SprintPlanSuggestion>(`/ai/projects/${projectId}/sprints/${sprintId}/plan`, {
        method: 'POST',
        body: { goal: value },
      }),
    onSuccess: (result) => {
      setSuggestion(result)
      setSelected(new Set(result.taskIds))
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Could not plan the sprint'),
  })

  if (!configured) return null

  const byId = new Map((backlog ?? []).map((t) => [t.id, t]))
  // The server only returns real backlog ids, but the backlog may still be loading.
  const tasks = suggestion?.taskIds.map((id) => byId.get(id)).filter((t) => t != null) ?? []

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function generate() {
    const value = goal.trim()
    if (value) plan.mutate(value)
  }

  async function assign() {
    const ids = tasks.map((t) => t.id).filter((id) => selected.has(id))
    if (ids.length === 0) return
    try {
      await Promise.all(ids.map((taskId) => move.mutateAsync({ taskId, sprintId })))
      toast.success(`Added ${ids.length} ${ids.length === 1 ? 'task' : 'tasks'} to the sprint`)
      setSuggestion(null)
      setGoal('')
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not add the tasks')
    }
  }

  const selectedCount = tasks.filter((t) => selected.has(t.id)).length

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-primary" />
          Plan with AI
        </CardTitle>
        <CardDescription>
          Describe the sprint goal — AI suggests backlog tasks to pull in, within capacity.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Field>
          <FieldLabel htmlFor="sprint-goal">Sprint goal</FieldLabel>
          <Textarea
            id="sprint-goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="e.g. Ship the password reset flow end to end"
            className="min-h-20"
          />
          <div>
            <Button onClick={generate} disabled={!goal.trim() || plan.isPending}>
              {plan.isPending ? <Spinner data-icon="inline-start" /> : <Sparkles data-icon="inline-start" />}
              {suggestion ? 'Re-suggest' : 'Suggest tasks'}
            </Button>
          </div>
        </Field>

        {suggestion && (
          <div className="flex flex-col gap-3 border-t pt-4">
            <p className="text-sm text-muted-foreground">{suggestion.reasoning}</p>
            {tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No backlog tasks fit this goal within the remaining capacity.
              </p>
            ) : (
              <>
                <ul className="flex flex-col gap-1.5">
                  {tasks.map((task) => (
                    <li key={task.id}>
                      <label className="flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors hover:bg-muted/50">
                        <Checkbox
                          checked={selected.has(task.id)}
                          onCheckedChange={() => toggle(task.id)}
                        />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">
                          {task.title}
                        </span>
                        <PriorityBadge priority={task.priority} />
                        {task.size && <SizeBadge size={task.size} />}
                      </label>
                    </li>
                  ))}
                </ul>
                <div>
                  <Button onClick={assign} disabled={selectedCount === 0 || move.isPending}>
                    {move.isPending ? <Spinner data-icon="inline-start" /> : <Plus data-icon="inline-start" />}
                    Add {selectedCount} to sprint
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
