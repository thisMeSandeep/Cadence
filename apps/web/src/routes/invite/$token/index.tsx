import { createFileRoute } from '@tanstack/react-router'
import { AcceptInvite } from '../../../features/auth/accept-invite'

export const Route = createFileRoute('/invite/$token/')({ component: RouteComponent })

function RouteComponent() {
  const { token } = Route.useParams()
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <AcceptInvite token={token} />
    </div>
  )
}
