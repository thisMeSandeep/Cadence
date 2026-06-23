import { Outlet, createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/$workspaceSlug')({ component: Layout })

function Layout() {
  return <Outlet />
}
