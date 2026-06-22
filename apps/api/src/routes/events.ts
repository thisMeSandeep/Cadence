import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { logger } from "@cadence/logger";
import { env } from "../config/env";
import { addConnection, removeConnection } from "../realtime/registry";
import { requireAuth, getUser } from "../middleware/session";
import type { AppVariables } from "../middleware/session";

// Mounted at /events — the single authenticated real-time stream per user (D3).
export const eventsRoutes = new Hono<{ Variables: AppVariables }>();

eventsRoutes.get("/", requireAuth, (c) => {
  const userId = getUser(c).id;
  return streamSSE(c, async (stream) => {
    const conn = addConnection(userId, stream);
    logger.debug({ userId, connId: conn.id }, "SSE connected");

    stream.onAbort(() => {
      removeConnection(userId, conn);
      logger.debug({ userId, connId: conn.id }, "SSE disconnected");
    });

    // Greet the client so it knows the stream is live.
    await stream.writeSSE({ event: "connected", data: JSON.stringify({ userId }) });

    // Hold the stream open, sending periodic pings so idle proxies don't close it. The loop ends
    // when the client disconnects (abort flips `stream.aborted` / makes writeSSE throw).
    while (!stream.aborted) {
      await stream.sleep(env.SSE_KEEPALIVE_MS);
      if (stream.aborted) break;
      try {
        await stream.writeSSE({ event: "ping", data: "" });
      } catch {
        break;
      }
    }
    removeConnection(userId, conn);
  });
});
