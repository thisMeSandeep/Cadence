import { TriangleAlert } from "lucide-react";
import { useSprintProgress, useSprintCapacity } from "./queries";
import { Progress } from "../../components/ui/progress";
import { Skeleton } from "../../components/ui/skeleton";

export function SprintProgress({
  projectId,
  sprintId,
}: {
  projectId: string;
  sprintId: string;
}) {
  const { data: progress, isPending: progressPending } = useSprintProgress(
    projectId,
    sprintId,
  );
  const { data: capacity, isPending: capacityPending } = useSprintCapacity(
    projectId,
    sprintId,
  );

  if (progressPending || capacityPending) return <Skeleton className="h-32" />;

  const total = progress?.total ?? 0;
  const done = progress?.done ?? 0;
  const inProgress = progress?.byStatus.in_progress ?? 0;
  const remaining = Math.max(total - done - inProgress, 0);
  const donePct = total === 0 ? 0 : Math.round((done / total) * 100);

  const cap = capacity?.capacity ?? null;
  const committed = capacity?.committed ?? 0;
  const overCommitted = cap !== null && committed > cap;
  const capPct =
    cap && cap > 0 ? Math.min(Math.round((committed / cap) * 100), 100) : 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <section className="flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-xs">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-medium">Progress</h3>
          <span className="text-2xl font-semibold tracking-tight text-foreground">
            {donePct}%
          </span>
        </div>
        <Progress value={donePct} className="h-2" />
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-primary" />
            {done} done
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-chart-1" />
            {inProgress} in progress
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-muted-foreground/40" />
            {remaining} remaining
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          {done}/{total} done
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-xs">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-medium">Capacity</h3>
          <span className="text-2xl font-semibold tracking-tight text-foreground">
            {cap === null
              ? `${committed} pts committed`
              : `${committed}/${cap} pts`}
          </span>
        </div>
        {cap === null ? (
          <p className="text-xs text-muted-foreground">
            No capacity set for this sprint.
          </p>
        ) : (
          <>
            <Progress
              value={capPct}
              className={overCommitted ? "h-2 [&>*]:bg-destructive" : "h-2"}
            />
            {overCommitted ? (
              <p className="flex items-center gap-1 text-xs text-destructive">
                <TriangleAlert className="size-3" />
                Over capacity by {committed - cap} pts
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {cap - committed} pts remaining
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
