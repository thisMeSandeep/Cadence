import type { ComponentType } from "react";
import {
  CheckSquare,
  CircleHelp,
  FolderKanban,
  LayoutGrid,
  ListTree,
  Rocket,
} from "lucide-react";
import { Button } from "./ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./ui/popover";

// The product's mental model (docs/cadence-product-plan.md): everything nests
// Workspace → Project → Sprint → Task → Sub-task. Keep this list in that order.
const GUIDE: {
  icon: ComponentType<{ className?: string }>;
  term: string;
  blurb: string;
}[] = [
  {
    icon: LayoutGrid,
    term: "Workspace",
    blurb:
      "Your team's home. It holds everyone who collaborates together and all of their projects.",
  },
  {
    icon: FolderKanban,
    term: "Project",
    blurb:
      "A distinct effort inside a workspace — a product, service, or initiative — with its own board and backlog.",
  },
  {
    icon: Rocket,
    term: "Sprint",
    blurb:
      "A time-boxed batch of work in a project. Plan tasks into a sprint to focus on what ships next.",
  },
  {
    icon: CheckSquare,
    term: "Task",
    blurb:
      "A single unit of work with a status, priority, assignee, and description. The thing you actually do.",
  },
  {
    icon: ListTree,
    term: "Sub-task",
    blurb: "A checklist item inside a task, for breaking bigger work into steps.",
  },
];

export function HelpMenu() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground"
          aria-label="Help and guide"
        >
          <CircleHelp />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-80 p-0">
        <div className="border-b px-4 py-3">
          <p className="text-sm font-semibold">How Cadence is organized</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            A quick guide to the pieces and how they fit together.
          </p>
        </div>
        <ul className="p-2">
          {GUIDE.map(({ icon: Icon, term, blurb }) => (
            <li
              key={term}
              className="flex gap-3 rounded-md px-2 py-2.5"
            >
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">{term}</p>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  {blurb}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <div className="border-t px-4 py-2.5 text-xs text-muted-foreground">
          Tip: they nest top to bottom — a task always lives in a project, inside
          a workspace.
        </div>
      </PopoverContent>
    </Popover>
  );
}
