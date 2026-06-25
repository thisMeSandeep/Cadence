import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { motion, useReducedMotion } from "motion/react";
import { Icon } from "@iconify/react";
import {
  ChevronDown,
  CircleHelp,
  Inbox,
  LayoutDashboard,
  PanelLeft,
  PanelLeftClose,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Users,
} from "lucide-react";
import { useWorkspaces } from "../features/workspaces/queries";
import { useProjects } from "../features/projects/queries";
import { WorkspaceSwitcher } from "../features/workspaces/workspace-switcher";
import { projectIconName } from "../features/projects/project-icons";
import { NotificationBell } from "../features/notifications/notification-bell";
import { UserMenu } from "./user-menu";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";
import { cn } from "../lib/utils";

const mainItems = [
  { label: "Settings", icon: Settings, to: "/" },
] as const;

const workspaceItems = [
  { label: "Home", icon: "fluent-emoji-flat:house", to: "/$workspaceSlug" },
  { label: "My tasks", icon: "fluent-emoji-flat:direct-hit", to: "/my-tasks" },
  {
    label: "Team",
    icon: "fluent-emoji-flat:busts-in-silhouette",
    to: "/$workspaceSlug/members",
  },
] as const;

const projectViews = [
  {
    label: "Board",
    icon: LayoutDashboard,
    to: "/$workspaceSlug/$projectKey/board",
  },
  {
    label: "List",
    icon: SlidersHorizontal,
    to: "/$workspaceSlug/$projectKey/list",
  },
  { label: "Backlog", icon: Inbox, to: "/$workspaceSlug/$projectKey/backlog" },
  {
    label: "Sprints",
    icon: Sparkles,
    to: "/$workspaceSlug/$projectKey/sprints",
  },
  { label: "Team", icon: Users, to: "/$workspaceSlug/$projectKey/team" },
] as const;

// The persistent shell around every authed screen: header (workspace switcher,
// global actions, notifications slot, user menu) over a content outlet.
// The single SSE connection mounts here in Phase 6.
export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const reduced = useReducedMotion();
  const { workspaceSlug, projectKey } = useParams({ strict: false });
  const { data: workspaces, isPending: workspacesPending } = useWorkspaces();
  const activeWorkspace = workspaces?.find(
    (workspace) => workspace.slug === workspaceSlug,
  );
  const { data: projects, isPending: projectsPending } = useProjects(
    activeWorkspace?.id ?? "",
  );

  return (
    <div className="flex min-h-svh bg-background text-foreground">
      <motion.aside
        initial={false}
        animate={{ width: collapsed ? 0 : SIDEBAR_WIDTH }}
        transition={
          reduced
            ? { duration: 0 }
            : { type: "spring", stiffness: 400, damping: 40 }
        }
        className={cn(
          "hidden shrink-0 overflow-hidden bg-sidebar/80 md:block",
          collapsed ? "md:border-r-0" : "border-r",
        )}
      >
        <div className="flex h-svh w-72 flex-col">
        <div className="flex h-16 items-center gap-3 px-4">
          <Link
            to="/"
            className="flex size-8 items-center justify-center rounded-md bg-foreground text-sm font-semibold text-background"
          >
            C
          </Link>
          <div className="min-w-0 flex-1">
            <WorkspaceSwitcher />
          </div>
          <NotificationBell />
        </div>

        <nav className="flex flex-1 flex-col gap-7 overflow-y-auto px-3 py-4">
          <div className="flex flex-col gap-0.5">
            {mainItems.map((item) => (
              <SidebarLink
                key={item.label}
                to={item.to}
                label={item.label}
                icon={item.icon}
              />
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <SectionLabel label="Workspace" />
            <div className="flex flex-col gap-0.5">
              {workspaceItems.map((item) =>
                item.to === "/my-tasks" ? (
                  <SidebarLink
                    key={item.label}
                    to={item.to}
                    label={item.label}
                    iconifyIcon={item.icon}
                  />
                ) : workspaceSlug ? (
                  <SidebarLink
                    key={item.label}
                    to={item.to}
                    params={{ workspaceSlug }}
                    label={item.label}
                    iconifyIcon={item.icon}
                  />
                ) : null,
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <SectionLabel label="Projects" />
            <div className="flex flex-col gap-0.5">
              {projectsPending && activeWorkspace ? (
                <>
                  <Skeleton className="h-8" />
                  <Skeleton className="h-8" />
                </>
              ) : (
                projects?.map((project) => (
                  <ProjectGroup
                    key={project.id}
                    workspaceSlug={activeWorkspace?.slug}
                    projectKey={project.key}
                    name={project.name}
                    icon={project.icon}
                    active={project.key === projectKey}
                  />
                ))
              )}
              {!projectsPending && activeWorkspace && !projects?.length && (
                <p className="px-2 text-xs text-muted-foreground">
                  No projects yet
                </p>
              )}
            </div>
          </div>
        </nav>

        <div className="border-t p-3">
          {workspacesPending ? (
            <Skeleton className="h-9" />
          ) : (
            <Link
              to="/"
              className="flex items-center gap-3 rounded-md px-2 py-2 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent"
            >
              <span className="flex size-7 items-center justify-center rounded-md bg-muted text-xs font-medium">
                {activeWorkspace?.name?.slice(0, 1).toUpperCase() ?? "C"}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {activeWorkspace?.name ?? "Cadence"}
              </span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </Link>
          )}
        </div>
        </div>
      </motion.aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center gap-3 border-b bg-background/95 px-4 md:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="hidden size-8 text-muted-foreground md:inline-flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={!collapsed}
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? <PanelLeft /> : <PanelLeftClose />}
          </Button>
          <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden md:inline">Projects</span>
            {projectKey && (
              <>
                <span className="hidden md:inline">/</span>
                <span className="truncate font-medium text-foreground">
                  {projectKey}
                </span>
              </>
            )}
          </div>
          <div className="flex-1" />
          <label className="hidden h-9 w-full max-w-sm items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground shadow-xs lg:flex">
            <Search className="size-4" />
            <span className="flex-1">Search...</span>
            <kbd className="rounded border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
              ⌘K
            </kbd>
          </label>
          <div className="h-5 w-px bg-border" />
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground"
            aria-label="Help"
          >
            <CircleHelp />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground"
            aria-label="Preferences"
          >
            <SlidersHorizontal />
          </Button>
          <UserMenu />
        </header>
        <main className="min-w-0 flex-1 overflow-hidden">{children}</main>
      </div>
    </div>
  );
}

const SIDEBAR_KEY = "cadence:sidebar-collapsed";
const SIDEBAR_WIDTH = 288; // 18rem — matches the inner w-72 wrapper.

// Persisted across reloads so the layout choice sticks.
function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(SIDEBAR_KEY) === "1",
  );
  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
  }, [collapsed]);
  return [collapsed, setCollapsed] as const;
}

function SectionLabel({ label }: { label: string }) {
  return (
    <p className="px-2.5 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
      {label}
    </p>
  );
}

function SidebarLink({
  to,
  params,
  label,
  icon: LucideIcon,
  iconifyIcon,
}: {
  to: string;
  params?: Record<string, string>;
  label: string;
  icon?: ComponentType<{ className?: string }>;
  iconifyIcon?: string;
}) {
  return (
    <Link
      to={to}
      params={params}
      activeProps={{
        className: "bg-sidebar-accent text-sidebar-accent-foreground",
      }}
      className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
    >
      {iconifyIcon ? (
        <Icon icon={iconifyIcon} className="size-4 shrink-0" />
      ) : LucideIcon ? (
        <LucideIcon className="size-4 shrink-0 text-muted-foreground" />
      ) : null}
      <span className="truncate">{label}</span>
    </Link>
  );
}

function ProjectGroup({
  workspaceSlug,
  projectKey,
  name,
  icon,
  active,
}: {
  workspaceSlug?: string;
  projectKey: string;
  name: string;
  icon: string | null;
  active: boolean;
}) {
  if (!workspaceSlug) return null;

  return (
    <div className="flex flex-col">
      <SidebarLink
        to="/$workspaceSlug/$projectKey/board"
        params={{ workspaceSlug, projectKey }}
        label={name}
        iconifyIcon={projectIconName(icon)}
      />
      <div
        className={cn(
          "mt-0.5 ml-[1.0625rem] hidden flex-col gap-0.5 border-l border-sidebar-border pl-3",
          active && "flex",
        )}
      >
        {projectViews.map((view) => (
          <SidebarLink
            key={view.label}
            to={view.to}
            params={{ workspaceSlug, projectKey }}
            label={view.label}
            icon={view.icon}
          />
        ))}
      </div>
    </div>
  );
}
