import { Icon } from "@iconify/react";
import { CheckSquare, TriangleAlert } from "lucide-react";
import { cn } from "../../lib/utils";
import { stripMarkdown } from "../../lib/markdown";
import type { Task } from "./hooks";
import { PriorityBadge, SizeBadge } from "./badges";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../../components/ui/avatar";
import { Badge } from "../../components/ui/badge";

export type TaskAssignee = { name: string; image: string | null };

const PRIORITY_ICON = {
  critical: "fluent-emoji-flat:collision",
  high: "fluent-emoji-flat:fire",
  medium: "fluent-emoji-flat:high-voltage",
  low: "fluent-emoji-flat:cloud",
} as const;

function initials(value: string) {
  const parts = value.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return value.slice(0, 2).toUpperCase();
}

// Pure presentational: the parent resolves `assignee` from project members and
// owns any click/drag behavior. No data fetching here.
export function TaskCard({
  task,
  assignee,
  className,
  ...props
}: { task: Task; assignee?: TaskAssignee } & React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "group flex flex-col gap-3 rounded-md border bg-card p-3 text-card-foreground shadow-xs transition-[border-color,transform,box-shadow] [transition-duration:var(--duration-fast)] hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm",
        className,
      )}
      {...props}
    >
      <div className="flex items-start gap-2">
        <Icon
          icon={PRIORITY_ICON[task.priority]}
          className="mt-0.5 size-4 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-medium leading-5">
            {task.title}
          </p>
          {task.description && (
            <p className="mt-1 line-clamp-1 text-xs leading-5 text-muted-foreground">
              {stripMarkdown(task.description)}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <PriorityBadge priority={task.priority} />
          {task.size && <SizeBadge size={task.size} />}
          {task.isBlocked && (
            <Badge variant="destructive" className="gap-1 font-normal">
              <TriangleAlert className="size-3" />
              Blocked
            </Badge>
          )}
          {(task.subTaskTotal ?? 0) > 0 && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <CheckSquare className="size-3" />
              {task.subTaskDone ?? 0}/{task.subTaskTotal}
            </span>
          )}
        </div>
        {assignee && (
          <Avatar className="size-6 shrink-0">
            {assignee.image && <AvatarImage src={assignee.image} alt="" />}
            <AvatarFallback className="text-[10px]">
              {initials(assignee.name)}
            </AvatarFallback>
          </Avatar>
        )}
      </div>
    </div>
  );
}
