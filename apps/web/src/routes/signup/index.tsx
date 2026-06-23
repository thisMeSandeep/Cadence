import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { SignUpForm } from '../../features/auth/sign-up-form'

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
    <div className="flex min-h-svh items-center justify-center p-6">
      <SignUpForm redirectTo={redirect} />
    </div>
  )
}
