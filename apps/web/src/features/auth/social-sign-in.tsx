import { useState } from 'react'
import { authClient } from '../../lib/auth-client'
import { Button } from '../../components/ui/button'
import { Spinner } from '../../components/ui/spinner'
import { useAuthProviders } from './use-auth-providers'
import googleIcon from '../../assets/icons/google.svg'
import githubIcon from '../../assets/icons/github.svg'

type Provider = 'google' | 'github'

// Social sign-in is a full-page redirect to the provider and back; on return Better Auth
// sends the browser to callbackURL on the web origin. Shown on both sign-in and sign-up
// since the OAuth flow creates the account on first use either way.
export function SocialSignIn({ redirectTo }: { redirectTo?: string }) {
  const providers = useAuthProviders()
  const [pending, setPending] = useState<Provider | null>(null)

  if (!providers.google && !providers.github) return null

  const signIn = async (provider: Provider) => {
    setPending(provider)
    // Absolute URL on the web origin so we land back inside the app, not the API.
    const callbackURL = new URL(redirectTo ?? '/home', window.location.origin).toString()
    const { error } = await authClient.signIn.social({ provider, callbackURL })
    // On success the browser has already navigated away; this only runs on failure.
    if (error) setPending(null)
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="flex flex-col gap-2">
        {providers.google && (
          <Button
            type="button"
            variant="outline"
            disabled={pending !== null}
            onClick={() => signIn('google')}
          >
            {pending === 'google' ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <img src={googleIcon} alt="" className="size-4" data-icon="inline-start" />
            )}
            Continue with Google
          </Button>
        )}
        {providers.github && (
          <Button
            type="button"
            variant="outline"
            disabled={pending !== null}
            onClick={() => signIn('github')}
          >
            {pending === 'github' ? (
              <Spinner data-icon="inline-start" />
            ) : (
              // The mark is near-black; invert it in dark mode so it stays visible.
              <img src={githubIcon} alt="" className="size-4 dark:invert" data-icon="inline-start" />
            )}
            Continue with GitHub
          </Button>
        )}
      </div>
    </div>
  )
}
