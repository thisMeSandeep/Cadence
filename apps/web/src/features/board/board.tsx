import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUpDown, Filter, LayoutGrid, Plus, Sparkles, X } from "lucide-react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import type { Priority, TaskStatus } from "@cadence/types";
import { useResolvedProject } from "../projects/queries";
import { useProjectMembers } from "../projects/team-queries";
import { useTasks } from "../tasks/hooks";
import type { Task } from "../tasks/hooks";
import { TaskCard, type TaskAssignee } from "../tasks/task-card";
import { CreateTaskDialog } from "../tasks/create-task-dialog";
import { TaskWriterDialog } from "../ai/task-writer-dialog";
import { useAIStatus } from "../ai/use-ai-status";
import { BoardColumn } from "./column";
import { useMoveTask } from "./use-move-task";
import { EmptyState } from "../../components/empty-state";
import { Button } from "../../components/ui/button";
import { AiWorkflowButton } from "../../components/custom-components/ai-workflow-button";
import { Skeleton } from "../../components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";

export type BoardFilters = {
  assigneeId?: string;
  priority?: Priority;
  sprintId?: string;
};

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "backlog", label: "Backlog" },
  { status: "todo", label: "To do" },
  { status: "in_progress", label: "In progress" },
  { status: "in_review", label: "In review" },
  { status: "done", label: "Done" },
];

const PRIORITY_RANK: Record<Priority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};
const PRIORITIES: Priority[] = ["critical", "high", "medium", "low"];
const ALL = "all"; // Select sentinel — Radix items can't have empty values.

// Target the column under the pointer, not the one closest to the dragged card's box.
// With closestCorners a short drag resolves back to the origin column, so the move
// silently no-ops and the card snaps home. Fall back to closestCorners only when the
// pointer is between columns (a gap), where pointerWithin finds nothing.
const boardCollision: CollisionDetection = (args) => {
  const byPointer = pointerWithin(args);
  return byPointer.length > 0 ? byPointer : closestCorners(args);
};

// Group tasks by status, ordered within a column by priority then creation.
function groupByStatus(tasks: Task[]) {
  const groups: Record<TaskStatus, Task[]> = {
    backlog: [],
    todo: [],
    in_progress: [],
    in_review: [],
    done: [],
  };
  for (const task of tasks) groups[task.status].push(task);
  for (const status of Object.keys(groups) as TaskStatus[]) {
    groups[status].sort(
      (a, b) =>
        PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
        a.createdAt.localeCompare(b.createdAt),
    );
  }
  return groups;
}

export function Board({
  workspaceSlug,
  projectKey,
  filters,
  onFiltersChange,
}: {
  workspaceSlug: string;
  projectKey: string;
  filters: BoardFilters;
  onFiltersChange: (next: Partial<BoardFilters>) => void;
}) {
  const { project, isPending } = useResolvedProject(workspaceSlug, projectKey);
  const projectId = project?.id ?? "";
  const { data: members } = useProjectMembers(projectId);
  const { data: tasks, isPending: tasksPending } = useTasks(projectId, filters);
  const ai = useAIStatus();

  const assignees = useMemo(() => {
    const map = new Map<string, TaskAssignee>();
    members?.forEach((m) =>
      map.set(m.userId, { name: m.name, image: m.image }),
    );
    return map;
  }, [members]);

  const groups = useMemo(() => groupByStatus(tasks ?? []), [tasks]);

  const move = useMoveTask(projectId);
  const navigate = useNavigate();
  // Open the detail drawer over the board via the `task` search param (rendered
  // by the project route); existing board filters in the URL are preserved.
  const openTask = (taskId: string) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, task: taskId }) });
  const [activeId, setActiveId] = useState<string | null>(null);
  // Pointer needs a small drag threshold so clicks still work; keyboard sensor
  // makes the board operable without a mouse.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  function onDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;
    const taskId = String(active.id);
    const newStatus = over.id as TaskStatus; // only columns are droppable
    const task = tasks?.find((t) => t.id === taskId);
    if (!task || task.status === newStatus) return;
    move.mutate({ taskId, status: newStatus });
  }

  const activeTask = tasks?.find((t) => t.id === activeId);

  if (isPending) {
    return <Skeleton className="m-6 h-64" />;
  }
  if (!project) {
    return (
      <p className="p-6 text-sm text-muted-foreground">Project not found.</p>
    );
  }

  const hasFilters = Boolean(
    filters.assigneeId || filters.priority || filters.sprintId,
  );
  const total = tasks?.length ?? 0;

  return (
    <div className="flex min-h-full flex-col gap-5 p-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" className="gap-2">
          <LayoutGrid data-icon="inline-start" />
          Board
        </Button>
        <div className="hidden h-5 w-px bg-border sm:block" />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Filter className="size-4" />
          <Select
            value={filters.priority ?? ALL}
            onValueChange={(v) =>
              onFiltersChange({
                priority: v === ALL ? undefined : (v as Priority),
              })
            }
          >
            <SelectTrigger size="sm" className="w-36 capitalize">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All priorities</SelectItem>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p} className="capitalize">
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.assigneeId ?? ALL}
            onValueChange={(v) =>
              onFiltersChange({ assigneeId: v === ALL ? undefined : v })
            }
          >
            <SelectTrigger size="sm" className="w-44">
              <SelectValue placeholder="Assignee" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All assignees</SelectItem>
              {members?.map((m) => (
                <SelectItem key={m.userId} value={m.userId}>
                  {m.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <ArrowUpDown data-icon="inline-start" />
          Sort
        </Button>

        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              onFiltersChange({
                assigneeId: undefined,
                priority: undefined,
                sprintId: undefined,
              })
            }
          >
            <X data-icon="inline-start" />
            Clear
          </Button>
        )}
        <div className="flex-1" />
        {ai.configured && (
          <TaskWriterDialog projectId={projectId}>
            <AiWorkflowButton title="Write with AI" icon={Sparkles} className="h-8" />
          </TaskWriterDialog>
        )}
        <CreateTaskDialog projectId={projectId}>
          <Button size="sm" className="shadow-xs">
            <Plus data-icon="inline-start" />
            New task
          </Button>
        </CreateTaskDialog>
      </div>

      {tasksPending ? (
        <Skeleton className="h-64" />
      ) : total === 0 && !hasFilters ? (
        <div className="flex min-h-[50vh] items-stretch">
          <EmptyState
            variant="no-task"
            title="No tasks yet"
            description="Create your first task to get the board going."
            action={
              <CreateTaskDialog projectId={projectId}>
                <Button>
                  <Plus data-icon="inline-start" />
                  New task
                </Button>
              </CreateTaskDialog>
            }
          />
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={boardCollision}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
          onDragCancel={() => setActiveId(null)}
        >
          <div className="scrollbar-thin flex gap-3 overflow-x-auto pb-4">
            {COLUMNS.map((col) => (
              <BoardColumn
                key={col.status}
                status={col.status}
                label={col.label}
                tasks={groups[col.status]}
                assignees={assignees}
                onOpenTask={openTask}
              />
            ))}
          </div>
          <DragOverlay>
            {activeTask && (
              <TaskCard
                task={activeTask}
                assignee={
                  activeTask.assigneeId
                    ? assignees.get(activeTask.assigneeId)
                    : undefined
                }
                className="rotate-1 shadow-sm"
              />
            )}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}
