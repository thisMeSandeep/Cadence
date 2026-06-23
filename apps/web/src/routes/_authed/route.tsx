import { Outlet, createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { sessionQueryOptions, useSession } from '../../hooks/use-session'
import { authClient } from '../../lib/auth-client'
import { qk } from '../../lib/query-keys'
import { Button } from '../../components/ui/button'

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
  // The real app shell (nav, switcher, user menu) replaces this in Step 10.
  const { data } = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  async function signOut() {
    await authClient.signOut()
    await queryClient.invalidateQueries({ queryKey: qk.me })
    navigate({ to: '/login' })
  }

  return (
    <div className="min-h-svh">
      <header className="flex items-center justify-between border-b p-4">
        <span className="text-sm text-muted-foreground">{data?.user.email}</span>
        <Button variant="outline" size="sm" onClick={signOut}>
          Sign out
        </Button>
      </header>
      <Outlet />
    </div>
  )
}
