import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/login/')({ component: RouteComponent })

function RouteComponent() {
  return <div className="p-8 text-muted-foreground">TODO: login</div>
}
