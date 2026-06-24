import { useMemo } from "react";
import { useProjectMembers } from "../projects/team-queries";
import { useSprintWorkload } from "./queries";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../../components/ui/avatar";
import { Skeleton } from "../../components/ui/skeleton";
import { initials } from "../tasks/mention-input";

export function Workload({
  projectId,
  sprintId,
}: {
  projectId: string;
  sprintId: string;
}) {
  const { data: members } = useProjectMembers(projectId);
  const { data: workload, isPending } = useSprintWorkload(projectId, sprintId);

  const memberById = useMemo(
    () => new Map((members ?? []).map((m) => [m.userId, m])),
    [members],
  );

  if (isPending) return <Skeleton className="h-24" />;

  // Sort heaviest first; unassigned last.
  const rows = [...(workload ?? [])].sort((a, b) => {
    if (a.assigneeId === null) return 1;
    if (b.assigneeId === null) return -1;
    return b.points - a.points || b.taskCount - a.taskCount;
  });
  const maxPoints = Math.max(1, ...rows.map((r) => r.points));

  return (
    <section className="flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-xs">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-medium">Workload</h3>
        <span className="text-xs text-muted-foreground">
          {rows.length} assignees
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No tasks in this sprint yet.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row) => {
            const member = row.assigneeId
              ? memberById.get(row.assigneeId)
              : undefined;
            const name = member?.name ?? "Unassigned";
            return (
              <li
                key={row.assigneeId ?? "unassigned"}
                className="flex items-center gap-3 rounded-md border bg-background/40 p-3"
              >
                <Avatar className="size-7 shrink-0">
                  {member?.image && <AvatarImage src={member.image} alt="" />}
                  <AvatarFallback className="text-[10px]">
                    {initials(name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate">{name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {row.taskCount} {row.taskCount === 1 ? "task" : "tasks"} ·{" "}
                      {row.points} pts
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${Math.round((row.points / maxPoints) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
