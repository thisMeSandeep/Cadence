import type { SSEStreamingApi } from "hono/streaming";

// In-memory registry of live SSE connections, keyed by user id (D3: one stream per user, but a
// user may have several tabs open, so each user maps to a *set* of connections). Single-instance
// only — horizontal scaling would need a shared pub/sub, a documented limitation.

export type Connection = { id: string; stream: SSEStreamingApi };

const connections = new Map<string, Set<Connection>>();

export function addConnection(userId: string, stream: SSEStreamingApi): Connection {
  const conn: Connection = { id: crypto.randomUUID(), stream };
  let set = connections.get(userId);
  if (!set) {
    set = new Set();
    connections.set(userId, set);
  }
  set.add(conn);
  return conn;
}

export function removeConnection(userId: string, conn: Connection): void {
  const set = connections.get(userId);
  if (!set) return;
  set.delete(conn);
  if (set.size === 0) connections.delete(userId);
}

// Connections currently open for a user (empty array if none).
export function connectionsFor(userId: string): Connection[] {
  const set = connections.get(userId);
  return set ? [...set] : [];
}

export function connectionCount(userId: string): number {
  return connections.get(userId)?.size ?? 0;
}
