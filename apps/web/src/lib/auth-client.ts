import { createAuthClient } from "better-auth/react"
import { env } from "./env"

// Better Auth client pointed at the API. The API serves auth under /api/auth
// (the client's default basePath), so only the origin needs configuring.
// credentials:"include" sends the session cookie — web and API are separate
// origins in dev, so the browser won't attach it otherwise.
export const authClient = createAuthClient({
  baseURL: env.apiUrl,
  fetchOptions: { credentials: "include" },
})
