import { insertNotifications } from "../db/notifications";
import { recipientsFor, dataFor, typeOf, type NotifyEvent } from "./policy";

// The one place notifications are created. Call sites name an event; this resolves recipients
// via the policy module and persists a row per recipient. (Step 27+ also pushes over SSE here.)
export async function notify(event: NotifyEvent) {
  const recipients = recipientsFor(event);
  if (recipients.length === 0) return [];

  const type = typeOf(event);
  const data = dataFor(event);
  return insertNotifications(recipients.map((userId) => ({ userId, type, data })));
}

export type { NotifyEvent };
