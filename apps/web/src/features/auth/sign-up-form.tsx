import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { authClient } from '../../lib/auth-client'
import { qk } from '../../lib/query-keys'
import { signUpSchema, type SignUpValues } from './schemas'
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

export function SignUpForm({ redirectTo }: { redirectTo?: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [verificationSent, setVerificationSent] = useState(false)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', email: '', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    // Where the verification link returns the browser — an absolute URL on the web
    // origin so a verified user lands back in the app, not on the API.
    const callbackURL = new URL(redirectTo ?? '/home', window.location.origin).toString()
    const { error } = await authClient.signUp.email({ ...values, callbackURL })
    if (error) {
      setError('root', { message: error.message ?? 'Could not create account' })
      return
    }
    // When verification is enforced, sign-up doesn't start a session — detect that by
    // the absence of a session and show "check your inbox" instead of bouncing through
    // the auth guard. Otherwise the user is already signed in, so continue.
    const { data: session } = await authClient.getSession()
    if (session?.user) {
      await queryClient.invalidateQueries({ queryKey: qk.me })
      navigate({ to: redirectTo ?? '/home' })
      return
    }
    setVerificationSent(true)
  })

  if (verificationSent) {
    return (
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Check your email</CardTitle>
          <CardDescription>
            We sent a verification link to your inbox. Click it to finish setting up
            your account.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <p className="text-center text-sm text-muted-foreground">
            Already verified?{' '}
            <Link to="/login" className="underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </CardFooter>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Create your account</CardTitle>
        <CardDescription>Start planning with your team on Cadence.</CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit}>
        <CardContent className="pb-6">
          <FieldGroup>
            {errors.root && <FieldError errors={[errors.root]} />}
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                autoComplete="name"
                aria-invalid={!!errors.name}
                {...register('name')}
              />
              <FieldError errors={[errors.name]} />
            </Field>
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
                autoComplete="new-password"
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
            Create account
          </Button>
          <SocialSignIn redirectTo={redirectTo} />
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
