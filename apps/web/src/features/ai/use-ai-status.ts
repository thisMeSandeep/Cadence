import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '../../lib/api'
import { qk } from '../../lib/query-keys'

// Whether this deployment has an AI key configured. Every AI affordance gates on
// this so the UI simply hides when AI is off, rather than letting calls 503 in
// the user's face. The flag can't change at runtime, so we never refetch it.
export function useAIStatus() {
  const { data } = useQuery({
    queryKey: qk.aiStatus,
    queryFn: () => apiFetch<{ configured: boolean }>('/ai/status'),
    staleTime: Infinity,
    gcTime: Infinity,
  })
  return { configured: data?.configured ?? false }
}
