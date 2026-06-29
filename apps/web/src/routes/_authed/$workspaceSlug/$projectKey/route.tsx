import { Link, Outlet, createFileRoute, useLocation } from "@tanstack/react-router";
import { z } from "zod";
import { Icon } from "@iconify/react";
import { Settings, Star, UserPlus } from "lucide-react";
import {
  useProjectManage,
  useProjectMembers,
} from "../../../../features/projects/team-queries";
import { projectIconName } from "../../../../features/projects/project-icons";
import { InviteMemberDialog } from "../../../../features/team/invite-member-dialog";
import { TaskDrawer } from "../../../../features/tasks/task-drawer";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "../../../../components/ui/avatar";
import { Button } from "../../../../components/ui/button";
import { Skeleton } from "../../../../components/ui/skeleton";

// `task` opens the detail drawer over whichever child view (board/list/…) is
// showing. Validated here at the project route so every child inherits it and a
// child's own filters (assignee, sprint, …) are preserved alongside it.
const searchSchema = z.object({
  task: z.string().optional(),
});

export const Route = createFileRoute("/_authed/$workspaceSlug/$projectKey")({
  validateSearch: searchSchema,
  component: Layout,
});

const TABS = [
  { to: "/$workspaceSlug/$projectKey/board", label: "Tasks" },
  { to: "/$workspaceSlug/$projectKey/list", label: "List" },
  { to: "/$workspaceSlug/$projectKey/backlog", label: "Backlog" },
  { to: "/$workspaceSlug/$projectKey/sprints", label: "Sprints" },
  { to: "/$workspaceSlug/$projectKey/risks", label: "Risks" },
  { to: "/$workspaceSlug/$projectKey/team", label: "Team" },
] as const;

// Cap the overlapping avatars; the rest roll up into a "+N" chip that links to
// the full member list on the Team tab.
const MAX_AVATARS = 5;

const tabBase =
  "border-b-2 border-transparent px-0.5 pb-3 text-sm text-muted-foreground transition-colors hover:text-foreground";
const tabActive =
  "border-b-2 border-primary px-0.5 pb-3 text-sm font-medium text-foreground";

function initials(value: string) {
  const parts = value.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return value.slice(0, 2).toUpperCase();
}

function Layout() {
  const { workspaceSlug, projectKey } = Route.useParams();
  const { task } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { workspace, project, canManage, isPending } = useProjectManage(
    workspaceSlug,
    projectKey,
  );
  const { data: members } = useProjectMembers(project?.id ?? "");
  // Anchor the close to the actual current path (e.g. /list, /risks). Without `to`,
  // navigate resolves to this layout route's path, which the index redirects to /board —
  // so closing would teleport off whichever view the drawer was opened over.
  const { pathname } = useLocation();
  const closeTask = () =>
    navigate({ to: pathname, search: (prev) => ({ ...prev, task: undefined }) });

  if (isPending) {
    return <Skeleton className="m-6 h-40" />;
  }
  if (!workspace || !project) {
    return (
      <p className="p-6 text-sm text-muted-foreground">Project not found.</p>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b bg-background px-6 pt-6">
        <div className="flex flex-col gap-5">
          <div className="flex items-start gap-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted">
              <Icon icon={projectIconName(project.icon)} className="size-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate text-2xl font-semibold tracking-tight">
                  {project.name}
                </h1>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground"
                  aria-label="Star project"
                >
                  <Star />
                </Button>
              </div>
              <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
                {project.description ||
                  `${project.key} project workspace for planning tasks, backlog, and sprint delivery.`}
              </p>
            </div>
            <div className="hidden shrink-0 items-center gap-3 md:flex">
              <Link
                to="/$workspaceSlug/$projectKey/team"
                params={{ workspaceSlug, projectKey }}
                className="flex -space-x-2 transition-opacity hover:opacity-90"
                aria-label="View project members"
              >
                {(members ?? []).slice(0, MAX_AVATARS).map((member) => (
                  <Avatar
                    key={member.userId}
                    className="size-8 border-2 border-background"
                    title={member.name}
                  >
                    {member.image && <AvatarImage src={member.image} alt="" />}
                    <AvatarFallback className="text-[10px]">
                      {initials(member.name)}
                    </AvatarFallback>
                  </Avatar>
                ))}
                {(members?.length ?? 0) > MAX_AVATARS && (
                  <span className="flex size-8 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-medium text-muted-foreground">
                    +{(members?.length ?? 0) - MAX_AVATARS}
                  </span>
                )}
              </Link>
              <InviteMemberDialog workspaceId={workspace.id}>
                <Button size="sm">
                  <UserPlus data-icon="inline-start" />
                  Invite
                </Button>
              </InviteMemberDialog>
              {canManage && (
                <Button
                  asChild
                  variant="outline"
                  size="icon"
                  className="size-9"
                  aria-label="Project settings"
                >
                  <Link
                    to="/$workspaceSlug/$projectKey/settings"
                    params={{ workspaceSlug, projectKey }}
                  >
                    <Settings />
                  </Link>
                </Button>
              )}
            </div>
          </div>
          <nav className="flex items-center gap-7 overflow-x-auto">
            {TABS.map((tab) => (
              <Link
                key={tab.to}
                to={tab.to}
                params={{ workspaceSlug, projectKey }}
                className={tabBase}
                activeProps={{ className: tabActive }}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <Outlet />
      </div>
      <TaskDrawer
        workspaceSlug={workspaceSlug}
        projectKey={projectKey}
        taskId={task}
        onClose={closeTask}
      />
    </div>
  );
}
