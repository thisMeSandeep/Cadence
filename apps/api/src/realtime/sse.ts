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
      try {
        await conn.stream.writeSSE(payload);
      } catch {
        // The client went away mid-write; drop the connection.
        removeConnection(userId, conn);
      }
    }
  }
}
