import type { ReactNode } from 'react'
import { useTheme } from 'next-themes'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from './ui/empty'

// Paired light/dark illustrations, imported statically so Vite hashes + bundles
// them. Add a variant by dropping its pair in src/assets/empty and listing here.
import noDataLight from '../assets/empty/light/no-data-light.svg'
import noDataDark from '../assets/empty/dark/no-data-dark.svg'
import noEventLight from '../assets/empty/light/no-event-light.svg'
import noEventDark from '../assets/empty/dark/no-event-dark.svg'
import noAccessLight from '../assets/empty/light/no-access-light.svg'
import noAccessDark from '../assets/empty/dark/no-access-dark.svg'
import noConversationLight from '../assets/empty/light/no-conversation-light.svg'
import noConversationDark from '../assets/empty/dark/no-conversation-dark.svg'
import emptyTrashLight from '../assets/empty/light/empty-trash-light.svg'
import emptyTrashDark from '../assets/empty/dark/empty-trash-dark.svg'
import noNotificationsLight from '../assets/empty/light/no-notifications-light.svg'
// TODO: no dark counterpart ships yet — reuse the light art until
// `no-notifications-dark.svg` is added to src/assets/empty/dark.
import noNotificationsDark from '../assets/empty/light/no-notifications-light.svg'
// A standalone illustration (not part of the light/dark SVG pairs). No dark
// variant ships yet, so reuse it for both modes.
import noTaskArt from '../assets/empty-state/no-task-empty-state.png'

const ILLUSTRATIONS = {
  'no-data': { light: noDataLight, dark: noDataDark },
  'no-event': { light: noEventLight, dark: noEventDark },
  'no-access': { light: noAccessLight, dark: noAccessDark },
  'no-conversation': { light: noConversationLight, dark: noConversationDark },
  'empty-trash': { light: emptyTrashLight, dark: emptyTrashDark },
  'no-notifications': { light: noNotificationsLight, dark: noNotificationsDark },
  'no-task': { light: noTaskArt, dark: noTaskArt },
} as const

export type EmptyVariant = keyof typeof ILLUSTRATIONS

// One reusable empty state: illustration (chosen by the active mode, never
// recolored) + title + optional description and action.
export function EmptyState({
  variant,
  title,
  description,
  action,
  className,
}: {
  variant: EmptyVariant
  title: string
  description?: ReactNode
  action?: ReactNode
  className?: string
}) {
  const { resolvedTheme } = useTheme()
  const pair = ILLUSTRATIONS[variant]
  const src = resolvedTheme === 'dark' ? pair.dark : pair.light

  return (
    <Empty className={className}>
      <EmptyHeader>
        <EmptyMedia>
          <img src={src} alt="" className="h-40 w-auto" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  )
}
