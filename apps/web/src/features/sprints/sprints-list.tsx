import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  Pencil,
  Play,
  Plus,
  SquareCheckBig,
  Target,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { SprintStatus } from "@cadence/types";
import { ApiError } from "../../lib/api";
import { useProjectManage } from "../projects/team-queries";
import {
  useSprints,
  useUpdateSprint,
  useDeleteSprint,
  type Sprint,
} from "./queries";
import { SprintDialog } from "./sprint-dialog";
import { EmptyState } from "../../components/empty-state";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";

const STATUS_LABELS: Record<SprintStatus, string> = {
  planned: "Planned",
  active: "Active",
  completed: "Completed",
};
// Display order for the groups.
const GROUPS: SprintStatus[] = ["active", "planned", "completed"];

function formatRange(start: string | null, end: string | null) {
  if (!start && !end) return null;
  const fmt = (d: string) =>
    new Date(d).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  return fmt((start ?? end)!);
}

export function SprintsList({
  workspaceSlug,
  projectKey,
}: {
  workspaceSlug: string;
  projectKey: string;
}) {
  const { project, canManage, isPending } = useProjectManage(
    workspaceSlug,
    projectKey,
  );
  const projectId = project?.id ?? "";
  const { data: sprints, isPending: sprintsPending } = useSprints(projectId);

  if (isPending) return <Skeleton className="m-6 h-64" />;
  if (!project)
    return (
      <p className="p-6 text-sm text-muted-foreground">Project not found.</p>
    );

  const hasActive = sprints?.some((s) => s.status === "active") ?? false;

  return (
    <div className="flex min-h-full flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Sprints</h1>
          <p className="text-sm text-muted-foreground">
            Plan cycles, start delivery, and review completed work.
          </p>
        </div>
        {canManage && (
          <SprintDialog projectId={projectId}>
            <Button size="sm">
              <Plus data-icon="inline-start" />
              New sprint
            </Button>
          </SprintDialog>
        )}
      </div>

      {sprintsPending ? (
        <Skeleton className="h-48" />
      ) : (sprints?.length ?? 0) === 0 ? (
        <div className="flex min-h-[50vh] items-stretch">
          <EmptyState
            variant="no-data"
            title="No sprints yet"
            description="Plan a sprint to start organizing work into cycles."
            action={
              canManage ? (
                <SprintDialog projectId={projectId}>
                  <Button>
                    <Plus data-icon="inline-start" />
                    New sprint
                  </Button>
                </SprintDialog>
              ) : undefined
            }
          />
        </div>
      ) : (
        GROUPS.filter((g) => sprints!.some((s) => s.status === g)).map(
          (group) => (
            <section key={group} className="flex flex-col gap-3">
              <h2 className="text-sm font-medium text-muted-foreground">
                {STATUS_LABELS[group]}
              </h2>
              <div className="flex flex-col gap-2">
                {sprints!
                  .filter((s) => s.status === group)
                  .map((sprint) => (
                    <SprintRow
                      key={sprint.id}
                      sprint={sprint}
                      projectId={projectId}
                      workspaceSlug={workspaceSlug}
                      projectKey={projectKey}
                      canManage={canManage}
                      hasActive={hasActive}
                    />
                  ))}
              </div>
            </section>
          ),
        )
      )}
    </div>
  );
}

const STATUS_BADGE: Record<SprintStatus, "default" | "secondary" | "outline"> =
  {
    active: "default",
    planned: "secondary",
    completed: "outline",
  };

function SprintRow({
  sprint,
  projectId,
  workspaceSlug,
  projectKey,
  canManage,
  hasActive,
}: {
  sprint: Sprint;
  projectId: string;
  workspaceSlug: string;
  projectKey: string;
  canManage: boolean;
  hasActive: boolean;
}) {
  const update = useUpdateSprint(projectId);
  const del = useDeleteSprint(projectId);
  const range = formatRange(sprint.startDate, sprint.endDate);

  function transition(status: SprintStatus, label: string) {
    update.mutate(
      { sprintId: sprint.id, patch: { status } },
      {
        onError: (e) =>
          toast.error(
            e instanceof ApiError ? e.message : `Could not ${label} sprint`,
          ),
      },
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card p-3 shadow-xs transition-colors hover:border-primary/40">
      <div className="hidden size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary sm:flex">
        <Target className="size-4" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <Link
            to="/$workspaceSlug/$projectKey/sprints/$sprintId"
            params={{ workspaceSlug, projectKey, sprintId: sprint.id }}
            className="truncate font-medium hover:underline"
          >
            {sprint.name}
          </Link>
          <Badge variant={STATUS_BADGE[sprint.status]}>
            {STATUS_LABELS[sprint.status]}
          </Badge>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {range && (
            <span className="flex items-center gap-1">
              <CalendarDays className="size-3" />
              {range}
            </span>
          )}
          {sprint.capacity != null && (
            <span>{sprint.capacity} pts capacity</span>
          )}
          {sprint.goal && <span className="truncate">{sprint.goal}</span>}
        </div>
      </div>

      {canManage && (
        <div className="flex shrink-0 items-center gap-1">
          {sprint.status === "planned" && (
            <Button
              size="sm"
              variant="secondary"
              disabled={hasActive || update.isPending}
              title={hasActive ? "Another sprint is already active" : undefined}
              onClick={() => transition("active", "start")}
            >
              <Play data-icon="inline-start" />
              Start
            </Button>
          )}
          {sprint.status === "active" && (
            <Button
              size="sm"
              variant="secondary"
              disabled={update.isPending}
              onClick={() => transition("completed", "complete")}
            >
              <SquareCheckBig data-icon="inline-start" />
              Complete
            </Button>
          )}
          <SprintDialog projectId={projectId} sprint={sprint}>
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label="Edit sprint"
            >
              <Pencil className="size-4" />
            </Button>
          </SprintDialog>
          <Button
            size="icon"
            variant="ghost"
            className="size-8 text-muted-foreground hover:text-destructive"
            aria-label="Delete sprint"
            onClick={() =>
              del.mutate(sprint.id, {
                onError: (e) =>
                  toast.error(
                    e instanceof ApiError
                      ? e.message
                      : "Could not delete sprint",
                  ),
              })
            }
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
