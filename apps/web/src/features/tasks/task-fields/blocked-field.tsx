import { useState } from 'react'
import { Switch } from '../../../components/ui/switch'
import { Button } from '../../../components/ui/button'
import { Textarea } from '../../../components/ui/textarea'
import { Field, FieldLabel } from '../../../components/ui/field'

// Blocking requires a note. Toggling on reveals the note + a confirm; unblocking
// is immediate and clears the note.
export function BlockedField({
  isBlocked,
  blockerNote,
  onChange,
}: {
  isBlocked: boolean
  blockerNote: string | null
  onChange: (patch: { isBlocked: boolean; blockerNote: string | null }) => void
}) {
  const [blocking, setBlocking] = useState(false)
  const [note, setNote] = useState('')

  function onToggle(next: boolean) {
    if (next) {
      // Don't commit yet — collect the required note first.
      setNote(blockerNote ?? '')
      setBlocking(true)
    } else {
      setBlocking(false)
      onChange({ isBlocked: false, blockerNote: null })
    }
  }

  const showNoteForm = blocking && !isBlocked

  return (
    <Field>
      <div className="flex items-center justify-between">
        <FieldLabel htmlFor="blocked">Blocked</FieldLabel>
        <Switch id="blocked" checked={isBlocked || blocking} onCheckedChange={onToggle} />
      </div>

      {showNoteForm && (
        <div className="flex flex-col gap-2">
          <Textarea
            placeholder="What's blocking this task?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            autoFocus
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={!note.trim()}
              onClick={() => {
                onChange({ isBlocked: true, blockerNote: note.trim() })
                setBlocking(false)
              }}
            >
              Block
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setBlocking(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {isBlocked && blockerNote && (
        <p className="text-sm text-muted-foreground">{blockerNote}</p>
      )}
    </Field>
  )
}
