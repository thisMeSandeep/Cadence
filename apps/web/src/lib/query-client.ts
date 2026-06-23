import { QueryClient } from "@tanstack/react-query"
import { ApiError } from "./api"

// The single QueryClient for the app. Server data is the source of truth (F2),
// so we keep a short staleTime and let background refetch keep things fresh.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // 30s — most screens tolerate slightly stale data
      retry: (failureCount, error) => {
        // A 4xx is the server saying the request was wrong; retrying won't help.
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false
        }
        return failureCount < 2
      },
    },
  },
})
