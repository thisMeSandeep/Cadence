// The one piece of runtime config the web app needs. Validated once, at module
// load, so a missing value fails loudly on boot instead of at the first request.
const apiUrl = import.meta.env.VITE_API_URL

if (!apiUrl) {
  throw new Error(
    "VITE_API_URL is not set. Copy apps/web/.env.example to apps/web/.env and set it.",
  )
}

export const env = {
  apiUrl,
} as const
