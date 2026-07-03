import { useState, type ReactNode } from "react"
import { Link } from "@tanstack/react-router"
import { AnimatePresence, motion, type Variants } from "motion/react"
import { Popover as PopoverPrimitive } from "radix-ui"
import { Bell } from "lucide-react"
import { timeAgo } from "../../lib/time"
import { cn } from "../../lib/utils"
import { transition, useMotionVariants } from "../../lib/motion"
import { Button } from "../../components/ui/button"
import {
  Popover,
  PopoverTrigger,
} from "../../components/ui/popover"
import { EmptyState } from "../../components/empty-state"
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
  unreadCount,
  type Notification,
} from "./queries"
import { notificationContent } from "./content"
import {
  useNotificationTarget,
  type NotificationTarget,
} from "./use-notification-target"

// Grows from the bell (left) edge on open, reverses faster on close.
const panel: Variants = {
  hidden: { opacity: 0, scale: 0.96, x: -6 },
  visible: { opacity: 1, scale: 1, x: 0, transition: transition.enter },
  exit: { opacity: 0, scale: 0.96, x: -6, transition: transition.exit },
}

export function NotificationBell() {
  const { data: notifications } = useNotifications()
  const markAll = useMarkAllNotificationsRead()
  const markRead = useMarkNotificationRead()
  const targetFor = useNotificationTarget()
  const [open, setOpen] = useState(false)

  const count = unreadCount(notifications)
  const isEmpty = !notifications || notifications.length === 0
  const variants = useMotionVariants(panel)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-8 text-muted-foreground"
          aria-label={count ? `Notifications, ${count} unread` : "Notifications"}
        >
          <Bell />
          {count > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-4 font-semibold text-primary-foreground">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      {/* Radix positions the Content; Motion owns the enter/exit inside it so
          AnimatePresence can play a real close animation (forceMount keeps it
          mounted while exiting). */}
      <AnimatePresence>
        {open && (
          <PopoverPrimitive.Portal forceMount>
            <PopoverPrimitive.Content
              forceMount
              side="right"
              align="start"
              sideOffset={8}
              collisionPadding={12}
              className="z-50 w-80 outline-none"
            >
              <motion.div
                variants={variants}
                initial="hidden"
                animate="visible"
                exit="exit"
                style={{ transformOrigin: "left center" }}
                className="relative overflow-hidden rounded-lg border border-primary/10 bg-popover/70 text-popover-foreground shadow-lg shadow-primary/10 ring-1 ring-primary/5 backdrop-blur-xl backdrop-saturate-150"
              >
                {/* Purple glass sheen — brand tint layered over the blur. */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/[0.06] via-transparent to-primary/[0.03]" />

                <div className="relative">
                  <div className="flex items-center justify-between border-b border-primary/10 px-3 py-2">
                    <span className="text-sm font-semibold">Notifications</span>
                    {count > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="-mr-1 h-auto px-2 py-1 text-xs font-medium"
                        onClick={() => markAll.mutate()}
                      >
                        Mark all read
                      </Button>
                    )}
                  </div>

                  {isEmpty ? (
                    <EmptyState
                      variant="no-notifications"
                      title="You're all caught up"
                      description="New activity on your tasks shows up here."
                      className="px-6 py-8"
                    />
                  ) : (
                    <div className="scrollbar-thin max-h-[24rem] overflow-y-auto overscroll-contain">
                      <ul className="divide-y divide-primary/10">
                        {notifications.map((n) => (
                          <NotificationItem
                            key={n.id}
                            notification={n}
                            target={targetFor(n)}
                            onActivate={() => {
                              if (!n.readAt) markRead.mutate(n.id)
                            }}
                            onNavigate={() => setOpen(false)}
                          />
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </motion.div>
            </PopoverPrimitive.Content>
          </PopoverPrimitive.Portal>
        )}
      </AnimatePresence>
    </Popover>
  )
}

function NotificationItem({
  notification,
  target,
  onActivate,
  onNavigate,
}: {
  notification: Notification
  target: NotificationTarget
  onActivate: () => void
  onNavigate: () => void
}) {
  const { icon: Icon, message } = notificationContent(notification)
  const unread = !notification.readAt

  const body = (
    <>
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm", unread && "font-medium")}>{message}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {timeAgo(notification.createdAt)}
        </span>
      </span>
      {unread && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
    </>
  )

  const className = cn(
    "flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors hover:bg-primary/10",
    unread && "bg-primary/[0.06]",
  )

  return <li>{renderRow(target, className, body, onActivate, onNavigate)}</li>
}

// A target renders a typed <Link> that also marks the notification read; without a
// target (e.g. unresolved project) it's a plain button that just marks it read.
function renderRow(
  target: NotificationTarget,
  className: string,
  body: ReactNode,
  onActivate: () => void,
  onNavigate: () => void,
) {
  const onClick = () => {
    onActivate()
    onNavigate()
  }

  if (target?.kind === "task") {
    return (
      <Link
        to="/$workspaceSlug/$projectKey/board"
        params={{
          workspaceSlug: target.workspaceSlug,
          projectKey: target.projectKey,
        }}
        search={{ task: target.taskId }}
        className={className}
        onClick={onClick}
      >
        {body}
      </Link>
    )
  }
  if (target?.kind === "sprint") {
    return (
      <Link
        to="/$workspaceSlug/$projectKey/sprints/$sprintId"
        params={{
          workspaceSlug: target.workspaceSlug,
          projectKey: target.projectKey,
          sprintId: target.sprintId,
        }}
        className={className}
        onClick={onClick}
      >
        {body}
      </Link>
    )
  }
  if (target?.kind === "members") {
    return (
      <Link
        to="/$workspaceSlug/members"
        params={{ workspaceSlug: target.workspaceSlug }}
        className={className}
        onClick={onClick}
      >
        {body}
      </Link>
    )
  }
  return (
    <button type="button" className={className} onClick={onActivate}>
      {body}
    </button>
  )
}
