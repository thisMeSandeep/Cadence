import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { prioritySchema, taskStatusSchema } from '@cadence/types'
import { TaskList } from '../../../../../features/list/task-list'

// Filters and sort live in the URL — shareable and reload-safe.
const searchSchema = z.object({
  status: taskStatusSchema.optional(),
  priority: prioritySchema.optional(),
  assigneeId: z.string().optional(),
  sprintId: z.string().optional(),
  sort: z.enum(['title', 'status', 'priority', 'size', 'created']).optional(),
  dir: z.enum(['asc', 'desc']).optional(),
})

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/list/')({
  validateSearch: searchSchema,
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug, projectKey } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <TaskList
      workspaceSlug={workspaceSlug}
      projectKey={projectKey}
      search={search}
      onChange={(next) => navigate({ search: (prev) => ({ ...prev, ...next }) })}
    />
  )
}
