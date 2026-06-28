import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { SignUpForm } from '../../features/auth/sign-up-form'
import { AuthLayout } from '../../features/auth/auth-layout'

const searchSchema = z.object({
  redirect: z.string().optional(),
})

export const Route = createFileRoute('/signup/')({
  validateSearch: searchSchema,
  component: RouteComponent,
})

function RouteComponent() {
  const { redirect } = Route.useSearch()
  return (
    <AuthLayout>
      <SignUpForm redirectTo={redirect} />
    </AuthLayout>
  )
}
