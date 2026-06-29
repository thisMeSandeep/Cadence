import { connectionsFor, removeConnection } from "./registry";

// A real-time message: a named event with an arbitrary JSON payload.
export type SSEMessage = { event: string; data: unknown };

// Fan an event out to every live connection of the given users. Best-effort and non-blocking by
// design: a dead connection is dropped (not retried), and having no listeners is a no-op — so
// call sites can publish freely without caring whether anyone is connected.
export async function publishToUsers(userIds: Iterable<string>, message: SSEMessage): Promise<void> {
  const payload = { event: message.event, data: JSON.stringify(message.data) };
  const seen = new Set<string>();
  for (const userId of userIds) {
    if (seen.has(userId)) continue;
    seen.add(userId);
    for (const conn of connectionsFor(userId)) {
      // A half-open connection (e.g. one the dev server cut, surfacing as
      // ERR_INCOMPLETE_CHUNKED_ENCODING in the browser) can leave writeSSE pending
      // forever rather than throwing. Skip aborted streams and cap every write, so a
      // dead connection is dropped instead of stalling the whole fan-out.
      if (conn.stream.aborted) {
        removeConnection(userId, conn);
        continue;
      }
      try {
        await withTimeout(conn.stream.writeSSE(payload), 1000);
      } catch {
        // The client went away mid-write (or stalled); drop the connection.
        removeConnection(userId, conn);
      }
    }
  }
}

// Reject after `ms` so a stalled SSE write can't block the fan-out indefinitely.
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("sse write timed out")), ms),
    ),
  ]);
}
