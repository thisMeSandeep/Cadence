import { Hono } from "hono";
import { MAX_AVATAR_BYTES, updateProfileSchema } from "@cadence/types";
import {
  getUserProfile,
  getPublicProfile,
  updateUserProfile,
  setUserImage,
  type ProfilePatch,
} from "../db/users";
import { uploadAvatar } from "../lib/storage";
import { HttpError } from "../lib/http-error";
import { validate } from "../lib/validate";
import { getUser, requireAuth } from "../middleware/session";
import type { AppVariables } from "../middleware/session";

// The signed-in user's own profile. Mounted at /me.
export const meRoutes = new Hono<{ Variables: AppVariables }>();

meRoutes.get("/", requireAuth, async (c) => {
  const profile = await getUserProfile(getUser(c).id);
  if (!profile) throw new HttpError(404, "User not found");
  return c.json(profile);
});

meRoutes.patch("/", requireAuth, validate("json", updateProfileSchema), async (c) => {
  const input = c.req.valid("json");
  // statusClearAt arrives as an ISO string; the column is a timestamp.
  const patch: ProfilePatch = {
    ...input,
    statusClearAt:
      input.statusClearAt === undefined
        ? undefined
        : input.statusClearAt === null
          ? null
          : new Date(input.statusClearAt),
  };
  const profile = await updateUserProfile(getUser(c).id, patch);
  return c.json(profile);
});

meRoutes.post("/avatar", requireAuth, async (c) => {
  const form = await c.req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "Expected a file in the 'file' field");
  if (file.size === 0) throw new HttpError(400, "File is empty");
  if (file.size > MAX_AVATAR_BYTES) throw new HttpError(413, "Image is too large (max 2 MB)");
  if (!file.type.startsWith("image/")) throw new HttpError(400, "File must be an image");

  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await uploadAvatar({ buffer, userId: getUser(c).id });
  const profile = await setUserImage(getUser(c).id, stored.url);
  return c.json(profile);
});

// Other users' public profiles. Mounted at /users.
export const userRoutes = new Hono<{ Variables: AppVariables }>();

userRoutes.get("/:userId", requireAuth, async (c) => {
  const profile = await getPublicProfile(c.req.param("userId"));
  if (!profile) throw new HttpError(404, "User not found");
  return c.json(profile);
});
