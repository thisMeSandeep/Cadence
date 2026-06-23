import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueryOptions } from '../../hooks/use-session'
import { AppShell } from '../../components/app-shell'

export const Route = createFileRoute('/_authed')({
  // Gate everything under _authed: load the session, bounce to /login if absent,
  // preserving where the user was headed so we can return them after sign-in.
  beforeLoad: async ({ context, location }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions)
    if (!session?.user) {
      throw redirect({ to: '/login', search: { redirect: location.href } })
    }
  },
  component: Layout,
})

function Layout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}
