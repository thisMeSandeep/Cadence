import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  ChevronDown,
  ChevronUp,
  Filter,
  ListFilter,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  PRIORITIES,
  TASK_SIZES,
  TASK_STATUSES,
  type Priority,
  type TaskStatus,
} from "@cadence/types";
import { ApiError } from "../../lib/api";
import { useResolvedProject } from "../projects/queries";
import { useProjectMembers } from "../projects/team-queries";
import { useTasks, useUpdateTask } from "../tasks/hooks";
import type { Task } from "../tasks/hooks";
import { PriorityBadge, SizeBadge } from "../tasks/badges";
import { CreateTaskDialog } from "../tasks/create-task-dialog";
import { TaskWriterDialog } from "../ai/task-writer-dialog";
import { useAIStatus } from "../ai/use-ai-status";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";

export type SortField = "title" | "status" | "priority" | "size" | "created";
export type ListSearch = {
  status?: TaskStatus;
  priority?: Priority;
  assigneeId?: string;
  sprintId?: string;
  sort?: SortField;
  dir?: "asc" | "desc";
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: "Backlog",
  todo: "To do",
  in_progress: "In progress",
  in_review: "In review",
  done: "Done",
};
const NONE = "none";
const STATUS_ORDER = Object.fromEntries(
  TASK_STATUSES.map((s, i) => [s, i]),
) as Record<TaskStatus, number>;
const PRIORITY_ORDER = Object.fromEntries(
  PRIORITIES.map((p, i) => [p, i]),
) as Record<Priority, number>;
const SIZE_ORDER: Record<string, number> = Object.fromEntries(
  TASK_SIZES.map((s, i) => [s, i]),
);

function compare(a: Task, b: Task, field: SortField): number {
  switch (field) {
    case "title":
      return a.title.localeCompare(b.title);
    case "status":
      return STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    case "priority":
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    case "size":
      return (
        (a.size ? SIZE_ORDER[a.size] : 99) - (b.size ? SIZE_ORDER[b.size] : 99)
      );
    case "created":
      return a.createdAt.localeCompare(b.createdAt);
  }
}

export function TaskList({
  workspaceSlug,
  projectKey,
  search,
  onChange,
}: {
  workspaceSlug: string;
  projectKey: string;
  search: ListSearch;
  onChange: (next: Partial<ListSearch>) => void;
}) {
  const { project, isPending } = useResolvedProject(workspaceSlug, projectKey);
  const projectId = project?.id ?? "";
  const { data: members } = useProjectMembers(projectId);
  const ai = useAIStatus();
  const filters = {
    status: search.status,
    priority: search.priority,
    assigneeId: search.assigneeId,
    sprintId: search.sprintId,
  };
  const { data: tasks, isPending: tasksPending } = useTasks(projectId, filters);

  const sorted = useMemo(() => {
    if (!tasks) return [];
    const field = search.sort;
    if (!field) return tasks;
    const factor = search.dir === "desc" ? -1 : 1;
    return [...tasks].sort((a, b) => compare(a, b, field) * factor);
  }, [tasks, search.sort, search.dir]);

  if (isPending) {
    return <Skeleton className="m-6 h-64" />;
  }
  if (!project) {
    return (
      <p className="p-6 text-sm text-muted-foreground">Project not found.</p>
    );
  }

  const hasFilters = Boolean(
    search.status || search.priority || search.assigneeId || search.sprintId,
  );

  function toggleSort(field: SortField) {
    if (search.sort === field) {
      onChange({ dir: search.dir === "asc" ? "desc" : "asc" });
    } else {
      onChange({ sort: field, dir: "asc" });
    }
  }

  function SortHeader({ field, label }: { field: SortField; label: string }) {
    const active = search.sort === field;
    return (
      <button
        type="button"
        onClick={() => toggleSort(field)}
        className="flex items-center gap-1 font-medium hover:text-foreground"
      >
        {label}
        {active &&
          (search.dir === "desc" ? (
            <ChevronDown className="size-3" />
          ) : (
            <ChevronUp className="size-3" />
          ))}
      </button>
    );
  }

  return (
    <div className="flex min-h-full flex-col gap-5 p-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm">
          <ListFilter data-icon="inline-start" />
          List
        </Button>
        <div className="hidden h-5 w-px bg-border sm:block" />
        <Filter className="size-4 text-muted-foreground" />
        <Select
          value={search.status ?? NONE}
          onValueChange={(v) =>
            onChange({ status: v === NONE ? undefined : (v as TaskStatus) })
          }
        >
          <SelectTrigger size="sm" className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>All statuses</SelectItem>
            {TASK_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={search.priority ?? NONE}
          onValueChange={(v) =>
            onChange({ priority: v === NONE ? undefined : (v as Priority) })
          }
        >
          <SelectTrigger size="sm" className="w-36 capitalize">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>All priorities</SelectItem>
            {PRIORITIES.map((p) => (
              <SelectItem key={p} value={p} className="capitalize">
                {p}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={search.assigneeId ?? NONE}
          onValueChange={(v) =>
            onChange({ assigneeId: v === NONE ? undefined : v })
          }
        >
          <SelectTrigger size="sm" className="w-44">
            <SelectValue placeholder="Assignee" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>All assignees</SelectItem>
            {members?.map((m) => (
              <SelectItem key={m.userId} value={m.userId}>
                {m.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              onChange({
                status: undefined,
                priority: undefined,
                assigneeId: undefined,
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
            <Button variant="outline" size="sm">
              <Sparkles data-icon="inline-start" />
              Write with AI
            </Button>
          </TaskWriterDialog>
        )}
        <CreateTaskDialog projectId={projectId}>
          <Button size="sm">
            <Plus data-icon="inline-start" />
            New task
          </Button>
        </CreateTaskDialog>
      </div>

      {tasksPending ? (
        <Skeleton className="h-64" />
      ) : (tasks?.length ?? 0) === 0 && !hasFilters ? (
        <div className="flex min-h-[50vh] items-stretch">
          <EmptyState
            variant="no-task"
            title="No tasks yet"
            description="Create a task to see it here."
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
      ) : sorted.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          No tasks match these filters.
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card shadow-xs">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <SortHeader field="title" label="Title" />
                </TableHead>
                <TableHead className="w-40">
                  <SortHeader field="status" label="Status" />
                </TableHead>
                <TableHead className="w-44">Assignee</TableHead>
                <TableHead className="w-28">
                  <SortHeader field="priority" label="Priority" />
                </TableHead>
                <TableHead className="w-20">
                  <SortHeader field="size" label="Size" />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  projectId={projectId}
                  members={members ?? []}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function TaskRow({
  task,
  projectId,
  members,
}: {
  task: Task;
  projectId: string;
  members: { userId: string; name: string }[];
}) {
  const update = useUpdateTask(projectId);

  function patch(
    patch: { status?: TaskStatus; assigneeId?: string | null },
    label: string,
  ) {
    update.mutate(
      { taskId: task.id, patch },
      {
        onError: (e) =>
          toast.error(
            e instanceof ApiError ? e.message : `Could not update ${label}`,
          ),
      },
    );
  }

  return (
    <TableRow className="h-14">
      <TableCell className="font-medium">
        <div className="flex items-center gap-2">
          <Link
            to="."
            search={(prev) => ({ ...prev, task: task.id })}
            className="truncate hover:underline"
          >
            {task.title}
          </Link>
          {task.isBlocked && <Badge variant="destructive">Blocked</Badge>}
        </div>
      </TableCell>
      <TableCell>
        <Select
          value={task.status}
          onValueChange={(v) => patch({ status: v as TaskStatus }, "status")}
        >
          <SelectTrigger size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TASK_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        <Select
          value={task.assigneeId ?? NONE}
          onValueChange={(v) =>
            patch({ assigneeId: v === NONE ? null : v }, "assignee")
          }
        >
          <SelectTrigger size="sm">
            <SelectValue placeholder="Unassigned" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>Unassigned</SelectItem>
            {members.map((m) => (
              <SelectItem key={m.userId} value={m.userId}>
                {m.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </TableCell>
      <TableCell>
        <PriorityBadge priority={task.priority} />
      </TableCell>
      <TableCell>
        {task.size ? (
          <SizeBadge size={task.size} />
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
    </TableRow>
  );
}
