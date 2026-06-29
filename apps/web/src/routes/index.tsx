import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQueryOptions } from '../hooks/use-session'
import { LandingPage } from '../features/marketing/landing-page'

// Public landing at `/`. Signed-in visitors skip the marketing page and go
// straight to their dashboard.
export const Route = createFileRoute('/')({
  beforeLoad: async ({ context }) => {
    const session = await context.queryClient.ensureQueryData(sessionQueryOptions)
    if (session?.user) {
      throw redirect({ to: '/home' })
    }
  },
  component: LandingPage,
})
