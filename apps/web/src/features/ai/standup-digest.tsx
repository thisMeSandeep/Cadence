import { apiFetch } from '../../lib/api'
import { DigestPanel } from './digest-panel'

// One-click standup digest of the active sprint (in progress / blocked / shipped),
// ready to paste into chat.
export function StandupDigest({
  projectId,
  sprintId,
}: {
  projectId: string
  sprintId: string
}) {
  return (
    <DigestPanel
      title="Standup digest"
      description="A paste-ready summary of the sprint's state — what's in progress, blocked, and shipped."
      action="Generate digest"
      request={() =>
        apiFetch<{ digest: string }>(
          `/ai/projects/${projectId}/sprints/${sprintId}/standup`,
          { method: 'POST' },
        ).then((r) => r.digest)
      }
    />
  )
}
