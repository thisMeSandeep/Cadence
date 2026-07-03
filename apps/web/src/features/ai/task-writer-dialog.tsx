import { type ReactNode, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Sparkles, Plus, X } from 'lucide-react'
import type { CreateTaskInput, TaskSuggestion } from '@cadence/types'
import { ApiError, apiFetch } from '../../lib/api'
import { cn } from '../../lib/utils'
import { useCreateTask } from '../tasks/hooks'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { Textarea } from '../../components/ui/textarea'
import { Spinner } from '../../components/ui/spinner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog'
import { Field, FieldLabel } from '../../components/ui/field'


export function TaskWriterDialog({
  projectId,
  children,
}: {
  projectId: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [idea, setIdea] = useState('')
  // The editable draft. Null until the writer returns something to review.
  const [draft, setDraft] = useState<TaskSuggestion | null>(null)

  const create = useCreateTask(projectId)
  const write = useMutation({
    mutationFn: (value: string) =>
      apiFetch<TaskSuggestion>('/ai/task-writer', { method: 'POST', body: { idea: value } }),
    onSuccess: (suggestion) => setDraft(suggestion),
    onError: (e) =>
      toast.error(e instanceof ApiError ? e.message : 'Could not draft a task'),
  })

  function reset() {
    setIdea('')
    setDraft(null)
    write.reset()
  }

  function generate() {
    const value = idea.trim()
    if (value) write.mutate(value)
  }

  function setCriterion(i: number, value: string) {
    if (!draft) return
    const next = [...draft.acceptanceCriteria]
    next[i] = value
    setDraft({ ...draft, acceptanceCriteria: next })
  }

  function removeCriterion(i: number) {
    if (!draft) return
    setDraft({
      ...draft,
      acceptanceCriteria: draft.acceptanceCriteria.filter((_, j) => j !== i),
    })
  }

  async function createTask() {
    if (!draft) return
    // Acceptance criteria aren't a task column — fold them into the description
    // as a checklist so nothing the user reviewed is lost.
    const criteria = draft.acceptanceCriteria.map((c) => c.trim()).filter(Boolean)
    const description = criteria.length
      ? `${draft.description.trim()}\n\n## Acceptance criteria\n${criteria.map((c) => `- [ ] ${c}`).join('\n')}`
      : draft.description.trim()
    const input: CreateTaskInput = {
      title: draft.title.trim(),
      description: description || undefined,
      status: 'backlog',
      priority: 'medium',
    }
    try {
      await create.mutateAsync(input)
      toast.success('Task created')
      setOpen(false)
      reset()
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not create task')
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        className={cn(
          'grid max-h-[85vh] grid-rows-[auto_1fr_auto] transition-[max-width]',
          draft ? 'sm:max-w-3xl' : 'sm:max-w-lg',
        )}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            Write a task with AI
          </DialogTitle>
          <DialogDescription>
            Describe the idea in a line — AI drafts a structured task you can edit before creating.
          </DialogDescription>
        </DialogHeader>

        <div className="scrollbar-thin -mx-1 min-h-0 space-y-4 overflow-y-auto px-1">
          <Field>
            <FieldLabel htmlFor="ai-idea">Idea</FieldLabel>
            <div className="flex gap-2">
              <Input
                id="ai-idea"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    generate()
                  }
                }}
                placeholder="e.g. Let users reset their password by email"
                autoFocus
              />
              <Button onClick={generate} disabled={!idea.trim() || write.isPending}>
                {write.isPending ? <Spinner data-icon="inline-start" /> : <Sparkles data-icon="inline-start" />}
                {draft ? 'Redraft' : 'Draft'}
              </Button>
            </div>
          </Field>

          {draft && (
            <div className="border-t pt-4">
              <Field className="mb-4">
                <FieldLabel htmlFor="ai-title">Title</FieldLabel>
                <Input
                  id="ai-title"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </Field>
              {/* Description and criteria sit side by side to keep the dialog short. */}
              <div className="grid gap-4 md:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="ai-description">Description</FieldLabel>
                  <Textarea
                    id="ai-description"
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className="min-h-40 resize-none md:h-full"
                  />
                </Field>
                <Field>
                  <FieldLabel>Acceptance criteria</FieldLabel>
                  <div className="flex flex-col gap-2">
                    {draft.acceptanceCriteria.map((c, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Input value={c} onChange={(e) => setCriterion(i, e.target.value)} />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 shrink-0 text-muted-foreground"
                          onClick={() => removeCriterion(i)}
                          aria-label="Remove criterion"
                        >
                          <X />
                        </Button>
                      </div>
                    ))}
                  </div>
                </Field>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          {draft && (
            <Button onClick={createTask} disabled={!draft.title.trim() || create.isPending}>
              {create.isPending ? <Spinner data-icon="inline-start" /> : <Plus data-icon="inline-start" />}
              Create task
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
