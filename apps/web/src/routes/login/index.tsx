import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { SignInForm } from '../../features/auth/sign-in-form'
import { AuthLayout } from '../../features/auth/auth-layout'

// `redirect` carries the path the auth guard bounced from, so sign-in can return
// the user there.
const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/login/')({
  validateSearch: searchSchema,
  component: RouteComponent,
})

function RouteComponent() {
  const { redirect } = Route.useSearch()
  return (
    <AuthLayout>
      <SignInForm redirectTo={redirect} />
    </AuthLayout>
  )
}
