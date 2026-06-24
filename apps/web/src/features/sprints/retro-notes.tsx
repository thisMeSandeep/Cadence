import { useState } from "react";
import { toast } from "sonner";
import { ApiError } from "../../lib/api";
import { useUpdateSprint, type Sprint } from "./queries";
import { Button } from "../../components/ui/button";
import { Textarea } from "../../components/ui/textarea";
import { Spinner } from "../../components/ui/spinner";

export function RetroNotes({
  projectId,
  sprint,
  canManage,
}: {
  projectId: string;
  sprint: Sprint;
  canManage: boolean;
}) {
  const update = useUpdateSprint(projectId);
  const [notes, setNotes] = useState(sprint.retroNotes ?? "");
  // Reseed if the sprint changes underneath us.
  const [seededId, setSeededId] = useState(sprint.id);
  if (seededId !== sprint.id) {
    setNotes(sprint.retroNotes ?? "");
    setSeededId(sprint.id);
  }

  const dirty = notes !== (sprint.retroNotes ?? "");

  function save() {
    update.mutate(
      { sprintId: sprint.id, patch: { retroNotes: notes.trim() } },
      {
        onSuccess: () => toast.success("Retro notes saved"),
        onError: (e) =>
          toast.error(
            e instanceof ApiError ? e.message : "Could not save notes",
          ),
      },
    );
  }

  return (
    <section className="flex flex-col gap-3 rounded-lg border bg-card p-4 shadow-xs">
      <div>
        <h3 className="text-sm font-medium">Retro notes</h3>
        <p className="text-xs text-muted-foreground">
          Capture decisions, follow-ups, and lessons from this cycle.
        </p>
      </div>
      {canManage ? (
        <>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What went well, what to improve…"
            className="min-h-32 bg-background/60"
          />
          <div className="flex justify-end">
            <Button
              size="sm"
              disabled={!dirty || update.isPending}
              onClick={save}
            >
              {update.isPending && <Spinner data-icon="inline-start" />}
              Save notes
            </Button>
          </div>
        </>
      ) : sprint.retroNotes ? (
        <p className="text-sm whitespace-pre-wrap text-muted-foreground">
          {sprint.retroNotes}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">No retro notes yet.</p>
      )}
    </section>
  );
}
