import * as React from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type AiWorkflowButtonProps = React.ComponentProps<"button"> & {
  title: string;
  icon: LucideIcon;
  ref?: React.Ref<HTMLButtonElement>;
};

// A button for AI workflows: thin rotating gradient border, design-token colors.
// The border is a spinning conic-gradient layer revealed only at the edge by an
// inset content surface painted with `bg-background`.
export function AiWorkflowButton({
  title,
  icon: Icon,
  className,
  ...props
}: AiWorkflowButtonProps) {
  return (
    <button
      data-slot="ai-workflow-button"
      className={cn(
        "group relative isolate inline-flex h-9 shrink-0 select-none items-center justify-center overflow-hidden rounded-lg p-px text-sm font-medium outline-none transition-transform",
        "focus-visible:ring-3 focus-visible:ring-ring/50",
        "active:translate-y-px disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {/* Rotating border layer — sits behind, oversized so the conic sweep fills the corners. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -z-10 left-1/2 top-1/2 aspect-square w-[140%] -translate-x-1/2 -translate-y-1/2",
          "bg-[conic-gradient(from_var(--ai-border-angle),transparent_0%,var(--chart-5)_15%,var(--primary)_35%,transparent_55%)]",
          "opacity-80 [animation:ai-border-spin_4s_linear_infinite] motion-reduce:animate-none",
          "group-hover:opacity-100",
        )}
      />

      {/* Content surface — inset by the p-px above to expose the thin border. */}
      <span className="inline-flex h-full w-full items-center justify-center gap-1.5 rounded-[calc(var(--radius)-1px)] bg-background px-3.5 text-foreground transition-colors group-hover:bg-muted">
        <Icon className="size-4 text-primary" aria-hidden />
        {title}
      </span>
    </button>
  );
}
