import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { authClient } from '../../lib/auth-client'
import { qk } from '../../lib/query-keys'
import { signInSchema, type SignInValues } from './schemas'
import { SocialSignIn } from './social-sign-in'
import { Button } from '../../components/ui/button'
import { Input } from '../../components/ui/input'
import { PasswordInput } from '../../components/ui/password-input'
import { Spinner } from '../../components/ui/spinner'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field'

export function SignInForm({ redirectTo }: { redirectTo?: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    // If sign-in is blocked by an unverified email, Better Auth resends the link; this
    // is where that link returns the browser (web origin, not the API).
    const callbackURL = new URL(redirectTo ?? '/home', window.location.origin).toString()
    const { error } = await authClient.signIn.email({ ...values, callbackURL })
    if (error) {
      // An unverified email blocks sign-in; Better Auth resends a fresh link, so say so.
      if (error.code === 'EMAIL_NOT_VERIFIED') {
        setError('root', {
          message:
            'Please verify your email first — we just sent you a new verification link.',
        })
        return
      }
      // Better Auth reports a single message (no per-field errors here).
      setError('root', { message: error.message ?? 'Could not sign in' })
      return
    }
    await queryClient.invalidateQueries({ queryKey: qk.me })
    navigate({ to: redirectTo ?? '/home' })
  })

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Welcome back to Cadence.</CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="pb-6">
          <FieldGroup>
            {errors.root && <FieldError errors={[errors.root]} />}
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                aria-invalid={!!errors.email}
                {...register('email')}
              />
              <FieldError errors={[errors.email]} />
            </Field>
            <Field data-invalid={!!errors.password}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                aria-invalid={!!errors.password}
                {...register('password')}
              />
              <FieldError errors={[errors.password]} />
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-3">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Spinner data-icon="inline-start" />}
            Sign in
          </Button>
          <SocialSignIn redirectTo={redirectTo} />
          <p className="text-center text-sm text-muted-foreground">
            No account?{' '}
            <Link to="/signup" className="underline underline-offset-4">
              Sign up
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
