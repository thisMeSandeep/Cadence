import { useState } from "react";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { Check, ChevronsUpDown, LayoutGrid, Plus, Settings } from "lucide-react";
import { useWorkspaces } from "./queries";
import { CreateWorkspaceDialog } from "./create-workspace-dialog";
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
              workspaces.map((w) => (
                <DropdownMenuItem
                  key={w.id}
                  onSelect={() =>
                    navigate({
                      to: "/$workspaceSlug",
                      params: { workspaceSlug: w.slug },
                    })
                  }
                >
                  <span className="truncate">{w.name}</span>
                  {w.slug === workspaceSlug && <Check data-icon="inline-end" />}
                </DropdownMenuItem>
              ))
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
