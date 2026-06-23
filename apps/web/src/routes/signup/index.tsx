import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/signup/')({ component: RouteComponent })

function RouteComponent() {
  return <div className="p-8 text-muted-foreground">TODO: signup</div>
}
