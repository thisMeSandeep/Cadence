import type { NotificationData, NotificationType, TaskStatus } from "@cadence/types";

// The single source of truth for "who gets notified" (D4). Every notification flows through
// recipientsFor() below — there is no scattered "also notify X" logic anywhere else. Each event
// carries the facts it needs (assignee, reporter, members, ...); the call site supplies those
// facts, this module decides the recipients. Pure and side-effect free, so it's easy to test.

export type NotifyEvent =
  | { type: "task_assigned"; actorId: string; projectId: string; taskId: string; assigneeId: string | null }
  | {
      type: "task_status_changed";
      actorId: string;
      projectId: string;
      taskId: string;
      status: TaskStatus;
      assigneeId: string | null;
      reporterId: string | null;
    }
  | {
      type: "comment_added";
      actorId: string;
      projectId: string;
      taskId: string;
      commentId: string;
      assigneeId: string | null;
      reporterId: string | null;
    }
  | {
      type: "mention";
      actorId: string;
      projectId: string;
      taskId: string;
      commentId: string;
      mentionedUserIds: string[];
    }
  | {
      type: "task_blocked";
      actorId: string;
      projectId: string;
      taskId: string;
      assigneeId: string | null;
      reporterId: string | null;
    }
  | { type: "sprint_started"; actorId: string; projectId: string; sprintId: string; memberIds: string[] }
  | { type: "invitation"; workspaceId: string; invitationId: string; recipientUserId: string }
  | { type: "due_soon"; projectId: string; taskId: string; assigneeId: string | null }
  | { type: "overdue"; projectId: string; taskId: string; assigneeId: string | null };

// The actor (the person who caused the event) is never notified about their own action.
function actorOf(event: NotifyEvent): string | null {
  return "actorId" in event ? event.actorId : null;
}

// Resolve the recipient user ids for an event. Drops nulls, the actor, and duplicates.
export function recipientsFor(event: NotifyEvent): string[] {
  const candidates = candidatesFor(event);
  const actor = actorOf(event);
  const seen = new Set<string>();
  const recipients: string[] = [];
  for (const id of candidates) {
    if (!id || id === actor || seen.has(id)) continue;
    seen.add(id);
    recipients.push(id);
  }
  return recipients;
}

// The raw candidate set per event — the "clearly-defined set of people, not everyone" rule.
function candidatesFor(event: NotifyEvent): (string | null)[] {
  switch (event.type) {
    case "task_assigned":
      return [event.assigneeId];
    case "task_status_changed":
      return [event.assigneeId, event.reporterId];
    case "comment_added":
      return [event.assigneeId, event.reporterId];
    case "mention":
      return event.mentionedUserIds;
    case "task_blocked":
      return [event.assigneeId, event.reporterId];
    case "sprint_started":
      return event.memberIds;
    case "invitation":
      return [event.recipientUserId];
    case "due_soon":
      return [event.assigneeId];
    case "overdue":
      return [event.assigneeId];
  }
}

// The persisted payload for an event (everything except the event type, which is its own column).
export function dataFor(event: NotifyEvent): NotificationData {
  switch (event.type) {
    case "task_assigned":
      return { actorId: event.actorId, projectId: event.projectId, taskId: event.taskId };
    case "task_status_changed":
      return {
        actorId: event.actorId,
        projectId: event.projectId,
        taskId: event.taskId,
        status: event.status,
      };
    case "comment_added":
    case "mention":
      return {
        actorId: event.actorId,
        projectId: event.projectId,
        taskId: event.taskId,
        commentId: event.commentId,
      };
    case "task_blocked":
      return { actorId: event.actorId, projectId: event.projectId, taskId: event.taskId };
    case "sprint_started":
      return { actorId: event.actorId, projectId: event.projectId, sprintId: event.sprintId };
    case "invitation":
      return { workspaceId: event.workspaceId, invitationId: event.invitationId };
    case "due_soon":
    case "overdue":
      return { projectId: event.projectId, taskId: event.taskId };
  }
}

// The notification type column equals the event type by design.
export function typeOf(event: NotifyEvent): NotificationType {
  return event.type;
}
