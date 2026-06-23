import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { prioritySchema } from '@cadence/types'
import { Board } from '../../../../../features/board/board'

// Board filters live in the URL (F2/F3), so they're shareable and survive reload.
const searchSchema = z.object({
  assigneeId: z.string().optional(),
  priority: prioritySchema.optional(),
  sprintId: z.string().optional(),
})

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/board/')({
  validateSearch: searchSchema,
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug, projectKey } = Route.useParams()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <Board
      workspaceSlug={workspaceSlug}
      projectKey={projectKey}
      filters={search}
      onFiltersChange={(next) => navigate({ search: (prev) => ({ ...prev, ...next }) })}
    />
  )
}
