import { useDroppable } from "@dnd-kit/core";
import { MoreHorizontal } from "lucide-react";
import type { TaskStatus } from "@cadence/types";
import { cn } from "../../lib/utils";
import type { Task } from "../tasks/hooks";
import type { TaskAssignee } from "../tasks/task-card";
import { DraggableCard } from "./draggable-card";
import { Button } from "../../components/ui/button";

const STATUS_DOT: Record<TaskStatus, string> = {
  backlog: "bg-muted-foreground/40",
  todo: "bg-muted-foreground/40",
  in_progress: "bg-chart-1",
  in_review: "bg-chart-3",
  done: "bg-primary",
};

export function BoardColumn({
  status,
  label,
  tasks,
  assignees,
  onOpenTask,
}: {
  status: TaskStatus;
  label: string;
  tasks: Task[];
  assignees: Map<string, TaskAssignee>;
  onOpenTask: (taskId: string) => void;
}) {
  // The column is the drop target; its id is the status a dropped task moves to.
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex w-72 shrink-0 flex-col rounded-lg border bg-muted/25 p-2 transition-colors",
        isOver && "border-primary/50 bg-primary/5",
      )}
    >
      <div className="flex items-center gap-2 px-1 pb-2 pt-1">
        <span className={cn("size-2 rounded-full", STATUS_DOT[status])} />
        <h3 className="text-sm font-medium">{label}</h3>
        <span className="text-xs text-muted-foreground">{tasks.length}</span>
        <div className="flex-1" />
        <Button
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground"
          aria-label={`${label} actions`}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </div>
      <div className="flex min-h-16 flex-col gap-2">
        {tasks.length === 0 ? (
          <p className="rounded-md border border-dashed bg-background/40 p-4 text-center text-xs text-muted-foreground">
            No tasks
          </p>
        ) : (
          tasks.map((task) => (
            <DraggableCard
              key={task.id}
              task={task}
              assignee={
                task.assigneeId ? assignees.get(task.assigneeId) : undefined
              }
              onOpen={() => onOpenTask(task.id)}
            />
          ))
        )}
      </div>
    </div>
  );
}
