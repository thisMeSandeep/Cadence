import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/invite/$token/')({ component: RouteComponent })

function RouteComponent() {
  const { token } = Route.useParams()
  return <div className="p-8 text-muted-foreground">TODO: accept invite ({token})</div>
}
