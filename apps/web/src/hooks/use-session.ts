import { queryOptions, useQuery } from "@tanstack/react-query"
import { authClient } from "../lib/auth-client"
import { ApiError } from "../lib/api"
import { qk } from "../lib/query-keys"

// The current session as a TanStack Query (F2: all server state lives in Query,
// auth included). The query returns the { session, user } payload, or null when
// signed out — being signed out is a valid state, not an error.
export const sessionQueryOptions = queryOptions({
  queryKey: qk.me,
  queryFn: async () => {
    const { data, error } = await authClient.getSession()
    if (error) {
      throw new ApiError(error.status ?? 500, error.message ?? "Failed to load session")
    }
    return data
  },
  // The session rarely changes mid-visit; don't refetch it on every mount.
  staleTime: 1000 * 60 * 5,
})

export function useSession() {
  return useQuery(sessionQueryOptions)
}
