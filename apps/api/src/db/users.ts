import { eq, sql } from "drizzle-orm";
import { user } from "@cadence/db";
import { db } from "./client";

// Find a user by email (case-insensitive). Used to notify an already-registered invitee.
export async function getUserByEmail(email: string) {
  const [row] = await db
    .select()
    .from(user)
    .where(eq(sql`lower(${user.email})`, email.toLowerCase()))
    .limit(1);
  return row;
}
