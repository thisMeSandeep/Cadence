import { useState } from "react";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { Check, ChevronsUpDown, LayoutGrid, Plus, Settings } from "lucide-react";
import { useWorkspaces } from "./queries";
import { CreateWorkspaceDialog } from "./create-workspace-dialog";
import { cn } from "../../lib/utils";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";

export function WorkspaceSwitcher() {
  const navigate = useNavigate();
  // The switcher sits above the $workspaceSlug segment, so the param is optional
  // (e.g. on /my-tasks there is no active workspace).
  const { workspaceSlug } = useParams({ strict: false });
  const { data: workspaces, isPending } = useWorkspaces();
  const [createOpen, setCreateOpen] = useState(false);

  if (isPending) {
    return <Skeleton className="h-9 w-40" />;
  }

  const active = workspaces?.find((w) => w.slug === workspaceSlug);
  const label = active?.name ?? "Select workspace";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="h-9 min-w-0 justify-between gap-2 px-2 font-medium text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <span className="truncate">{label}</span>
            <ChevronsUpDown
              data-icon="inline-end"
              className="text-muted-foreground"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-60">
          <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
          <DropdownMenuGroup>
            {workspaces?.length ? (
              workspaces.map((w) => {
                const isActive = w.slug === workspaceSlug;
                return (
                  <DropdownMenuItem
                    key={w.id}
                    className={cn("gap-2", isActive && "bg-sidebar-accent")}
                    onSelect={() =>
                      navigate({
                        to: "/$workspaceSlug",
                        params: { workspaceSlug: w.slug },
                      })
                    }
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                      {w.name.charAt(0).toUpperCase()}
                    </span>
                    <span className={cn("truncate", isActive && "font-medium")}>
                      {w.name}
                    </span>
                    {isActive && (
                      <Check
                        data-icon="inline-end"
                        className="text-green-600 dark:text-green-500"
                      />
                    )}
                  </DropdownMenuItem>
                );
              })
            ) : (
              <DropdownMenuItem disabled>No workspaces yet</DropdownMenuItem>
            )}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          {active && (
            <DropdownMenuItem asChild>
              <Link
                to="/$workspaceSlug/settings"
                params={{ workspaceSlug: active.slug }}
              >
                <Settings data-icon="inline-start" />
                Workspace settings
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => setCreateOpen(true)}>
            <Plus data-icon="inline-start" />
            Create workspace
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/home">
              <LayoutGrid data-icon="inline-start" />
              All workspaces
            </Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CreateWorkspaceDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
}
