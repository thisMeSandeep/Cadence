import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Inbox, Plus, Sparkles } from "lucide-react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { toast } from "sonner";
import { ApiError } from "../../lib/api";
import { cn } from "../../lib/utils";
import { useResolvedProject } from "../projects/queries";
import { useProjectMembers } from "../projects/team-queries";
import { useSprints } from "../sprints/queries";
import { SprintDialog } from "../sprints/sprint-dialog";
import { TaskCard, type TaskAssignee } from "../tasks/task-card";
import { DraggableCard } from "../board/draggable-card";
import type { Task } from "../tasks/hooks";
import { useBacklog, useSprintTasks, useMoveTaskToSprint } from "./hooks";
import { EmptyState } from "../../components/empty-state";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";

// Droppable column ids — the side a dragged task lands on.
const UNPLANNED = "unplanned";
const SPRINT = "sprint";

// Prefer the column under the pointer; fall back to closestCorners in the gap
// between columns (same approach the board uses).
const backlogCollision: CollisionDetection = (args) => {
  const byPointer = pointerWithin(args);
  return byPointer.length > 0 ? byPointer : closestCorners(args);
};

export function Backlog({
  workspaceSlug,
  projectKey,
}: {
  workspaceSlug: string;
  projectKey: string;
}) {
  const { project, isPending } = useResolvedProject(workspaceSlug, projectKey);
  const projectId = project?.id ?? "";
  const { data: members } = useProjectMembers(projectId);
  const { data: sprints } = useSprints(projectId);
  const { data: backlog, isPending: backlogPending } = useBacklog(projectId);
  const move = useMoveTaskToSprint(projectId);
  const navigate = useNavigate();

  // Only planned/active sprints can receive planning work.
  const targets = useMemo(
    () => (sprints ?? []).filter((s) => s.status !== "completed"),
    [sprints],
  );
  const defaultId = useMemo(
    () =>
      targets.find((s) => s.status === "active")?.id ?? targets[0]?.id ?? null,
    [targets],
  );
  const [selected, setSelected] = useState<string | null>(null);
  const targetId = selected ?? defaultId;
  const targetSprint = targets.find((s) => s.id === targetId);

  const { data: sprintTasks, isPending: sprintTasksPending } = useSprintTasks(
    projectId,
    targetId ?? "",
  );

  const assignees = useMemo(() => {
    const map = new Map<string, TaskAssignee>();
    members?.forEach((m) =>
      map.set(m.userId, { name: m.name, image: m.image }),
    );
    return map;
  }, [members]);

  const [activeId, setActiveId] = useState<string | null>(null);
  // Small drag threshold so a plain click still opens the task; keyboard sensor
  // keeps planning operable without a mouse.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  if (isPending) return <Skeleton className="m-6 h-64" />;
  if (!project)
    return (
      <p className="p-6 text-sm text-muted-foreground">Project not found.</p>
    );

  function moveTo(taskId: string, sprintId: string | null, label: string) {
    move.mutate(
      { taskId, sprintId },
      {
        onError: (e) =>
          toast.error(e instanceof ApiError ? e.message : `Could not ${label}`),
      },
    );
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;
    const taskId = String(active.id);
    if (over.id === SPRINT) {
      // Only unplanned tasks move in, and only when there's a sprint to receive them.
      if (!targetId || !backlog?.some((t) => t.id === taskId)) return;
      moveTo(taskId, targetId, "move task to sprint");
    } else if (over.id === UNPLANNED) {
      if (!sprintTasks?.some((t) => t.id === taskId)) return;
      moveTo(taskId, null, "return task to backlog");
    }
  }

  const assigneeFor = (task: Task) =>
    task.assigneeId ? assignees.get(task.assigneeId) : undefined;

  const activeTask =
    backlog?.find((t) => t.id === activeId) ??
    sprintTasks?.find((t) => t.id === activeId);

  function Row({ task, action }: { task: Task; action: React.ReactNode }) {
    return (
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <DraggableCard
            task={task}
            assignee={assigneeFor(task)}
            onOpen={() =>
              navigate({ to: ".", search: (prev) => ({ ...prev, task: task.id }) })
            }
          />
        </div>
        {action}
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col gap-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Backlog planning
          </h1>
          <p className="text-sm text-muted-foreground">
            {targetId
              ? "Drag a task onto the sprint to commit it, or use the arrows."
              : "Create a planned sprint to start committing work to it."}
          </p>
        </div>
        {targets.length > 0 && (
          <Select value={targetId ?? undefined} onValueChange={setSelected}>
            <SelectTrigger size="sm" className="w-56">
              <SelectValue placeholder="Select a sprint" />
            </SelectTrigger>
            <SelectContent>
              {targets.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                  {s.status === "active" ? " (active)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={backlogCollision}
        onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="grid min-h-0 gap-4 lg:grid-cols-2">
          {/* Unplanned column — tasks not committed to any sprint (sprintId null). */}
          <DropColumn
            id={UNPLANNED}
            header={
              <h2 className="flex items-center gap-2 px-1 text-sm font-medium">
                <Inbox className="size-4 text-muted-foreground" />
                Unplanned
                <span className="text-xs text-muted-foreground">
                  {backlog?.length ?? 0}
                </span>
              </h2>
            }
          >
            {backlogPending ? (
              <Skeleton className="h-48" />
            ) : (backlog?.length ?? 0) === 0 ? (
              <div className="flex min-h-64 items-stretch">
                <EmptyState
                  variant="empty-trash"
                  title="Nothing unplanned"
                  description="Every task is committed to a sprint, or none have been created yet."
                />
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {backlog!.map((task) => (
                  <Row
                    key={task.id}
                    task={task}
                    action={
                      <Button
                        size="icon"
                        variant="secondary"
                        className="size-9 shrink-0"
                        disabled={!targetId || move.isPending}
                        title={
                          targetId
                            ? `Move to ${targetSprint?.name}`
                            : "No sprint to move into"
                        }
                        aria-label="Move to sprint"
                        onClick={() =>
                          moveTo(task.id, targetId, "move task to sprint")
                        }
                      >
                        <ArrowRight className="size-4" />
                      </Button>
                    }
                  />
                ))}
              </div>
            )}
          </DropColumn>

          {/* Sprint column */}
          <DropColumn
            id={SPRINT}
            header={
              <h2 className="flex items-center gap-2 px-1 text-sm font-medium">
                <Sparkles className="size-4 text-primary" />
                {targetSprint ? targetSprint.name : "Sprint"}
                {targetSprint && (
                  <>
                    <Badge
                      variant={
                        targetSprint.status === "active" ? "default" : "secondary"
                      }
                    >
                      {targetSprint.status === "active" ? "Active" : "Planned"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {sprintTasks?.length ?? 0}
                    </span>
                  </>
                )}
              </h2>
            }
          >
            {!targetId ? (
              <div className="flex min-h-64 items-stretch">
                <EmptyState
                  variant="no-data"
                  title="No sprint to plan"
                  description="Create a planned or active sprint to assign work to it."
                  action={
                    <SprintDialog projectId={projectId}>
                      <Button>
                        <Plus data-icon="inline-start" />
                        Create sprint
                      </Button>
                    </SprintDialog>
                  }
                />
              </div>
            ) : sprintTasksPending ? (
              <Skeleton className="h-48" />
            ) : (sprintTasks?.length ?? 0) === 0 ? (
              <p className="rounded-md border border-dashed bg-background/40 p-6 text-center text-sm text-muted-foreground">
                Drag tasks here, or use the arrows in the backlog.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {sprintTasks!.map((task) => (
                  <Row
                    key={task.id}
                    task={task}
                    action={
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-9 shrink-0"
                        disabled={move.isPending}
                        title="Return to backlog"
                        aria-label="Return to backlog"
                        onClick={() =>
                          moveTo(task.id, null, "return task to backlog")
                        }
                      >
                        <ArrowLeft className="size-4" />
                      </Button>
                    }
                  />
                ))}
              </div>
            )}
          </DropColumn>
        </div>

        <DragOverlay>
          {activeTask && (
            <TaskCard
              task={activeTask}
              assignee={assigneeFor(activeTask)}
              className="rotate-1 shadow-sm"
            />
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}

// A planning column that accepts dropped task cards. Highlights while a card is over it.
function DropColumn({
  id,
  header,
  children,
}: {
  id: string;
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section
      ref={setNodeRef}
      className={cn(
        "flex min-h-0 flex-col gap-3 rounded-lg border bg-muted/20 p-3 transition-colors",
        isOver && "border-primary/50 bg-primary/5",
      )}
    >
      {header}
      {children}
    </section>
  );
}
