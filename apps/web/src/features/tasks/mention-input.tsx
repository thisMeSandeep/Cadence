import { useEffect, useRef, useState } from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar'
import { cn } from '../../lib/utils'
import type { ProjectMember } from '../projects/team-queries'

// Mentions are stored canonically as @[Display Name](userId) — the format the API
// parses. In the editor each mention is an atomic, non-editable chip showing just
// @Name (the id rides along on data-mention); we serialize back to the token on read.
const MENTION = /@\[([^\]]*)\]\(([^)]+)\)/g
// An @ at the start or after whitespace, then word chars up to the caret.
const TRIGGER = /(?:^|\s)@(\w*)$/

export function initials(value: string) {
  const parts = value.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return value.slice(0, 2).toUpperCase()
}

function chipEl(name: string, id: string) {
  const span = document.createElement('span')
  span.dataset.mention = id
  span.contentEditable = 'false'
  span.className = 'rounded bg-primary/15 px-1 font-medium text-primary'
  span.textContent = `@${name}`
  return span
}

// Render the canonical body into the editor as text + chip nodes.
function buildInitial(root: HTMLElement, value: string) {
  root.replaceChildren()
  let last = 0
  let match: RegExpExecArray | null
  MENTION.lastIndex = 0
  while ((match = MENTION.exec(value))) {
    if (match.index > last) root.appendChild(document.createTextNode(value.slice(last, match.index)))
    root.appendChild(chipEl(match[1], match[2]))
    last = match.index + match[0].length
  }
  if (last < value.length) root.appendChild(document.createTextNode(value.slice(last)))
}

// Walk the editor DOM back into the canonical token string.
function serialize(root: HTMLElement): string {
  let out = ''
  const walk = (node: Node) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        out += child.textContent ?? ''
      } else if (child instanceof HTMLElement) {
        if (child.dataset.mention) {
          out += `@[${(child.textContent ?? '').replace(/^@/, '')}](${child.dataset.mention})`
        } else if (child.tagName === 'BR') {
          out += '\n'
        } else {
          if (out && !out.endsWith('\n')) out += '\n' // a block boundary (div/p)
          walk(child)
        }
      }
    })
  }
  walk(root)
  return out
}

function placeCaretEnd(el: HTMLElement) {
  el.focus()
  const range = document.createRange()
  range.selectNodeContents(el)
  range.collapse(false)
  const sel = window.getSelection()
  sel?.removeAllRanges()
  sel?.addRange(range)
}

export function MentionInput({
  members,
  initialValue = '',
  onChange,
  placeholder,
  autoFocus,
  className,
  onSubmit,
}: {
  members: ProjectMember[]
  initialValue?: string
  onChange: (next: string) => void
  placeholder?: string
  autoFocus?: boolean
  className?: string
  // Cmd/Ctrl+Enter submits, unless the autocomplete is capturing Enter.
  onSubmit?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState<string | null>(null)
  const [highlight, setHighlight] = useState(0)
  const [empty, setEmpty] = useState(initialValue.length === 0)

  // Seed the editor once. It's uncontrolled afterwards (React never rewrites its
  // children), so the caret is never disturbed — reset by remounting via `key`.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    buildInitial(el, initialValue)
    setEmpty(serialize(el).length === 0)
    if (autoFocus) placeCaretEnd(el)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const matches =
    query !== null
      ? members.filter((m) => m.name.toLowerCase().includes(query.toLowerCase())).slice(0, 6)
      : []
  const open = query !== null && matches.length > 0

  function emit() {
    const el = ref.current
    if (!el) return
    const text = serialize(el)
    setEmpty(text.length === 0)
    onChange(text)
  }

  // Recompute the active @query from the live caret position.
  function refresh() {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed || sel.anchorNode?.nodeType !== Node.TEXT_NODE) {
      setQuery(null)
      return
    }
    const before = (sel.anchorNode.textContent ?? '').slice(0, sel.anchorOffset)
    const match = TRIGGER.exec(before)
    if (match) {
      setQuery(match[1])
      setHighlight(0)
    } else {
      setQuery(null)
    }
  }

  function pick(member: ProjectMember) {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0 || sel.anchorNode?.nodeType !== Node.TEXT_NODE) return
    const node = sel.anchorNode as Text
    const offset = sel.anchorOffset
    const text = node.textContent ?? ''
    const match = TRIGGER.exec(text.slice(0, offset))
    if (!match) return
    const atIndex = offset - match[1].length - 1 // position of '@'
    const tail = text.slice(offset)
    node.textContent = text.slice(0, atIndex)

    const parent = node.parentNode!
    const chip = chipEl(member.name, member.userId)
    const spaceAndTail = document.createTextNode(` ${tail}`) // nbsp keeps a caret seat after the chip
    parent.insertBefore(spaceAndTail, node.nextSibling)
    parent.insertBefore(chip, spaceAndTail)

    const range = document.createRange()
    range.setStart(spaceAndTail, 1)
    range.collapse(true)
    sel.removeAllRanges()
    sel.addRange(range)

    setQuery(null)
    emit()
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (open) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setHighlight((h) => (h + 1) % matches.length)
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setHighlight((h) => (h - 1 + matches.length) % matches.length)
        return
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault()
        pick(matches[highlight])
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        setQuery(null)
        return
      }
    }
    if (onSubmit && (e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault()
      onSubmit()
    }
  }

  return (
    <div className="relative">
      <div
        ref={ref}
        role="textbox"
        aria-multiline="true"
        aria-label={placeholder}
        contentEditable
        suppressContentEditableWarning
        onInput={() => {
          emit()
          refresh()
        }}
        onKeyUp={refresh}
        onMouseUp={refresh}
        onKeyDown={onKeyDown}
        onBlur={() => setQuery(null)}
        className={cn(
          'min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm whitespace-pre-wrap break-words outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30',
          className,
        )}
      />
      {empty && placeholder && (
        <span className="pointer-events-none absolute left-2.5 top-2 text-sm text-muted-foreground">
          {placeholder}
        </span>
      )}
      {open && (
        <ul className="absolute z-20 mt-1 max-h-56 w-64 overflow-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
          {matches.map((member, i) => (
            <li key={member.userId}>
              <button
                type="button"
                // onMouseDown (not click) so the editor's blur doesn't close the
                // list before the pick registers.
                onMouseDown={(e) => {
                  e.preventDefault()
                  pick(member)
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm',
                  i === highlight ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50',
                )}
              >
                <Avatar className="size-5">
                  {member.image && <AvatarImage src={member.image} alt="" />}
                  <AvatarFallback className="text-[9px]">{initials(member.name)}</AvatarFallback>
                </Avatar>
                <span className="truncate">{member.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
