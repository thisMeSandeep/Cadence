import { useEffect } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { env } from "../lib/env"
import { applyBoardEvent, applyNotificationEvent, type BoardEvent } from "../lib/realtime"
import type { Notification } from "../features/notifications/queries"
import { useSession } from "./use-session"

// The single per-user SSE connection (D3). Opened once for the authed app, it
// patches the Query cache as board events arrive (see lib/realtime) so the board
// and list update live. Closes on sign-out (the authed layout unmounts) and
// reconnects after a drop.
export function useEventStream() {
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const userId = session?.user.id

  useEffect(() => {
    if (!userId) return

    let source: EventSource | null = null
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined
    let stopped = false

    function connect() {
      // withCredentials sends the session cookie cross-origin; CORS allows it.
      const es = new EventSource(`${env.apiUrl}/events`, { withCredentials: true })
      source = es

      es.addEventListener("board", (e) => {
        try {
          applyBoardEvent(queryClient, JSON.parse((e as MessageEvent).data) as BoardEvent)
        } catch {
          // Ignore a malformed payload rather than tear down the stream.
        }
      })

      es.addEventListener("notification", (e) => {
        try {
          applyNotificationEvent(queryClient, JSON.parse((e as MessageEvent).data) as Notification)
        } catch {
          // Ignore a malformed payload rather than tear down the stream.
        }
      })

      es.addEventListener("error", () => {
        // The browser auto-retries transient drops on its own. If it gave up and
        // fully closed (e.g. a server restart), recreate after a short backoff.
        if (es.readyState === EventSource.CLOSED && !stopped) {
          clearTimeout(reconnectTimer)
          reconnectTimer = setTimeout(connect, 3000)
        }
      })
    }

    connect()

    return () => {
      stopped = true
      clearTimeout(reconnectTimer)
      source?.close()
    }
  }, [userId, queryClient])
}
