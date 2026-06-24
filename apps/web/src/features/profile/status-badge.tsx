import { cn } from "../../lib/utils";
import type { Profile } from "./queries";
import { STATUS_PRESETS, activeStatus } from "./status";

// Renders a user's active status (icon + label, optional message). Nothing if
// there's no status or it has auto-cleared.
export function StatusBadge({
  profile,
  className,
  showMessage = true,
}: {
  profile: Pick<Profile, "status" | "statusClearAt" | "statusMessage">;
  className?: string;
  showMessage?: boolean;
}) {
  const status = activeStatus(profile);
  if (!status) return null;
  const preset = STATUS_PRESETS[status];
  const Icon = preset.icon;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm", className)}>
      <Icon className={cn("size-4 shrink-0", preset.color)} />
      <span className="font-medium">{preset.label}</span>
      {showMessage && profile.statusMessage && (
        <span className="truncate text-muted-foreground">
          · {profile.statusMessage}
        </span>
      )}
    </span>
  );
}
