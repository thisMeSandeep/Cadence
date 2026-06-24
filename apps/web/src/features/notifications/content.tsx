import {
  AlarmClock,
  AtSign,
  Clock,
  MessageSquare,
  OctagonAlert,
  Rocket,
  SquareArrowRight,
  UserPlus,
  type LucideIcon,
} from "lucide-react"
import type { NotificationType } from "@cadence/types"
import type { Notification } from "./queries"

type Content = { icon: LucideIcon; message: string }

// The message and icon for each notification type. The list endpoint returns ids,
// not names, so messages stay generic — the link takes the user to the detail.
export function notificationContent(n: Notification): Content {
  const map: Record<NotificationType, Content> = {
    task_assigned: { icon: UserPlus, message: "You were assigned a task" },
    task_status_changed: {
      icon: SquareArrowRight,
      message: n.data.status
        ? `A task moved to ${statusLabel(n.data.status)}`
        : "A task changed status",
    },
    comment_added: { icon: MessageSquare, message: "New comment on a task" },
    mention: { icon: AtSign, message: "You were mentioned in a comment" },
    task_blocked: { icon: OctagonAlert, message: "A task was marked blocked" },
    sprint_started: { icon: Rocket, message: "A sprint has started" },
    invitation: { icon: UserPlus, message: "You were invited to a workspace" },
    due_soon: { icon: Clock, message: "A task is due soon" },
    overdue: { icon: AlarmClock, message: "A task is overdue" },
  }
  return map[n.type]
}

function statusLabel(status: string) {
  return status.replace(/_/g, " ")
}
