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

// Columns safe to return for the signed-in user (their own profile).
const ownProfile = {
  id: user.id,
  name: user.name,
  email: user.email,
  image: user.image,
  status: user.status,
  statusMessage: user.statusMessage,
  statusClearAt: user.statusClearAt,
  bio: user.bio,
  jobTitle: user.jobTitle,
  pronouns: user.pronouns,
  location: user.location,
  createdAt: user.createdAt,
};

// Public profile omits email (teammates can see everything else).
const { email: _email, ...publicProfile } = ownProfile;

export type ProfilePatch = {
  name?: string;
  bio?: string | null;
  jobTitle?: string | null;
  pronouns?: string | null;
  location?: string | null;
  status?: string | null;
  statusMessage?: string | null;
  statusClearAt?: Date | null;
};

export async function getUserProfile(id: string) {
  const [row] = await db.select(ownProfile).from(user).where(eq(user.id, id)).limit(1);
  return row;
}

export async function getPublicProfile(id: string) {
  const [row] = await db
    .select(publicProfile)
    .from(user)
    .where(eq(user.id, id))
    .limit(1);
  return row;
}

export async function updateUserProfile(id: string, patch: ProfilePatch) {
  const [row] = await db.update(user).set(patch).where(eq(user.id, id)).returning(ownProfile);
  return row;
}

export async function setUserImage(id: string, image: string) {
  const [row] = await db
    .update(user)
    .set({ image })
    .where(eq(user.id, id))
    .returning(ownProfile);
  return row;
}
