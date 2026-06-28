import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

type AuthProviders = { google: boolean; github: boolean }

// Which social logins this deployment has configured. Gates the buttons so we only
// show ones that work — matching how AI surfaces gate on /ai/status. Configuration
// can't change at runtime, so this is cached for the session.
export function useAuthProviders() {
  const { data } = useQuery({
    queryKey: qk.authProviders,
    queryFn: () => apiFetch<AuthProviders>('/auth/providers'),
    staleTime: Infinity,
    gcTime: Infinity,
  })
  return { google: data?.google ?? false, github: data?.github ?? false }
}
