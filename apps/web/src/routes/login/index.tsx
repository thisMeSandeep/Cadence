import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

// `redirect` carries the path the auth guard bounced from, so sign-in can return
// the user there. The sign-in form (Step 8) reads it.
const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/login/')({
  validateSearch: searchSchema,
  component: RouteComponent,
})

function RouteComponent() {
  return <div className="p-8 text-muted-foreground">TODO: login</div>
}
