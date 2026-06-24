import { TriangleAlert } from 'lucide-react'
import { useSprintProgress, useSprintCapacity } from './queries'
import { Progress } from '../../components/ui/progress'
import { Skeleton } from '../../components/ui/skeleton'

export function SprintProgress({ projectId, sprintId }: { projectId: string; sprintId: string }) {
  const { data: progress, isPending: progressPending } = useSprintProgress(projectId, sprintId)
  const { data: capacity, isPending: capacityPending } = useSprintCapacity(projectId, sprintId)

  if (progressPending || capacityPending) return <Skeleton className="h-32" />

  const total = progress?.total ?? 0
  const done = progress?.done ?? 0
  const inProgress = progress?.byStatus.in_progress ?? 0
  const remaining = Math.max(total - done - inProgress, 0)
  const donePct = total === 0 ? 0 : Math.round((done / total) * 100)

  const cap = capacity?.capacity ?? null
  const committed = capacity?.committed ?? 0
  const overCommitted = cap !== null && committed > cap
  const capPct = cap && cap > 0 ? Math.min(Math.round((committed / cap) * 100), 100) : 0

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="flex flex-col gap-2 rounded-lg border p-4">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-medium">Progress</h3>
          <span className="text-xs text-muted-foreground">
            {done}/{total} done
          </span>
        </div>
        <Progress value={donePct} />
        <div className="flex gap-4 text-xs text-muted-foreground">
          <span>{done} done</span>
          <span>{inProgress} in progress</span>
          <span>{remaining} remaining</span>
        </div>
      </section>

      <section className="flex flex-col gap-2 rounded-lg border p-4">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-medium">Capacity</h3>
          <span className="text-xs text-muted-foreground">
            {cap === null ? `${committed} pts committed` : `${committed}/${cap} pts`}
          </span>
        </div>
        {cap === null ? (
          <p className="text-xs text-muted-foreground">No capacity set for this sprint.</p>
        ) : (
          <>
            <Progress value={capPct} className={overCommitted ? '[&>*]:bg-destructive' : undefined} />
            {overCommitted ? (
              <p className="flex items-center gap-1 text-xs text-destructive">
                <TriangleAlert className="size-3" />
                Over capacity by {committed - cap} pts
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">{cap - committed} pts remaining</p>
            )}
          </>
        )}
      </section>
    </div>
  )
}
