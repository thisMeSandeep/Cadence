import { Link, useNavigate } from '@tanstack/react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch, ApiError } from '../../lib/api'
import { qk } from '../../lib/query-keys'
import { useSession } from '../../hooks/use-session'
import { Button } from '../../components/ui/button'
import { Spinner } from '../../components/ui/spinner'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'

type Membership = { workspaceId: string }
type Workspace = { id: string; slug: string; name: string }

// The API has no public "get invitation by token" endpoint, so we can't preview
// the workspace/role before accepting. The flow is driven by the accept call:
// its success redirects into the workspace; its error code names the problem.
export function AcceptInvite({ token }: { token: string }) {
  const { data: session, isPending } = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const invitePath = `/invite/${token}`

  const accept = useMutation({
    mutationFn: () =>
      apiFetch<Membership>('/invitations/accept', { method: 'POST', body: { token } }),
    onSuccess: async (membership) => {
      await queryClient.invalidateQueries({ queryKey: qk.me })
      // Resolve the joined workspace's slug to land the user inside it.
      const workspaces = await queryClient.fetchQuery({
        queryKey: qk.workspaces,
        queryFn: () => apiFetch<Workspace[]>('/workspaces'),
      })
      const ws = workspaces.find((w) => w.id === membership.workspaceId)
      navigate(ws ? { to: '/$workspaceSlug', params: { workspaceSlug: ws.slug } } : { to: '/home' })
    },
  })

  if (isPending) {
    return <Spinner />
  }

  // Signed out — route through auth first, preserving the invite link so the
  // sign-in/up forms return here to resume acceptance.
  if (!session?.user) {
    return (
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>You're invited to Cadence</CardTitle>
          <CardDescription>Sign in or create an account to join the workspace.</CardDescription>
        </CardHeader>
        <CardFooter className="flex-col items-stretch gap-3">
          <Button asChild>
            <Link to="/login" search={{ redirect: invitePath }}>
              Sign in
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/signup" search={{ redirect: invitePath }}>
              Create account
            </Link>
          </Button>
        </CardFooter>
      </Card>
    )
  }

  const error = accept.error
  const message =
    error instanceof ApiError
      ? error.status === 410
        ? 'This invitation has expired.'
        : error.status === 403
          ? `This invitation is for a different email address. You're signed in as ${session.user.email}.`
          : error.status === 404
            ? 'This invitation is invalid or has already been used.'
            : error.message
      : null

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Join workspace</CardTitle>
        <CardDescription>
          Accept the invitation, signed in as {session.user.email}.
        </CardDescription>
      </CardHeader>
      {message && (
        <CardContent>
          <p className="text-sm text-destructive">{message}</p>
        </CardContent>
      )}
      <CardFooter>
        <Button onClick={() => accept.mutate()} disabled={accept.isPending}>
          {accept.isPending && <Spinner data-icon="inline-start" />}
          Accept invitation
        </Button>
      </CardFooter>
    </Card>
  )
}
