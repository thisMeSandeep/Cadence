import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { WorkspaceSwitcher } from '../features/workspaces/workspace-switcher'
import { UserMenu } from './user-menu'

// The persistent shell around every authed screen: header (workspace switcher,
// global actions, notifications slot, user menu) over a content outlet.
// The single SSE connection mounts here in Phase 6.
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center gap-3 border-b px-4">
        <Link to="/" className="text-sm font-semibold tracking-tight">
          Cadence
        </Link>
        <WorkspaceSwitcher />
        <div className="flex-1" />
        {/* Notifications slot — Phase 5. */}
        <UserMenu />
      </header>
      <main className="flex-1">{children}</main>
    </div>
  )
}
