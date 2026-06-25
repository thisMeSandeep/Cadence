import { apiFetch } from '../../lib/api'
import { DigestPanel } from './digest-panel'

// Post-sprint recap of a completed sprint: what was delivered, what slipped, and
// notable themes — ready to copy into a retro doc.
export function SprintSummary({
  projectId,
  sprintId,
}: {
  projectId: string
  sprintId: string
}) {
  return (
    <DigestPanel
      title="Sprint summary"
      description="A recap of what was delivered, what slipped, and notable themes from this sprint."
      action="Generate summary"
      request={() =>
        apiFetch<{ summary: string }>(
          `/ai/projects/${projectId}/sprints/${sprintId}/summary`,
          { method: 'POST' },
        ).then((r) => r.summary)
      }
    />
  )
}
