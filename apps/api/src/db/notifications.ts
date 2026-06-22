import { notifications, type NewNotification } from "@cadence/db";
import { db } from "./client";

// Persist a batch of notifications (one row per recipient). Returns the inserted rows.
export async function insertNotifications(rows: NewNotification[]) {
  if (rows.length === 0) return [];
  return db.insert(notifications).values(rows).returning();
}
