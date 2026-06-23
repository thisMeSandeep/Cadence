import { env } from "./env"

// Thrown for any non-2xx API response. Carries the HTTP status and, for
// validation failures, the per-field messages the backend reported.
export class ApiError extends Error {
  readonly status: number
  readonly fields?: Record<string, string[]>

  constructor(status: number, message: string, fields?: Record<string, string[]>) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.fields = fields
  }
}

// Like RequestInit, but `body` is the value to send — apiFetch JSON-encodes it.
type ApiFetchOptions = Omit<RequestInit, "body"> & { body?: unknown }

// One typed wrapper over fetch that every query and mutation goes through.
// Prefixes the API base URL, always sends the session cookie, JSON-encodes
// object bodies, and turns any failure into an ApiError.
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options
  const isJsonBody = body !== undefined && !(body instanceof FormData)

  const res = await fetch(`${env.apiUrl}${path}`, {
    ...rest,
    credentials: "include",
    headers: {
      ...(isJsonBody ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: isJsonBody ? JSON.stringify(body) : (body as BodyInit | null | undefined),
  })

  if (!res.ok) {
    throw await toApiError(res)
  }

  // 204 No Content has nothing to parse.
  if (res.status === 204) {
    return undefined as T
  }

  return (await res.json()) as T
}

// Parse the API's error body into an ApiError. The standard shape is
// { error: { message, fields? } }; a few endpoints return { error: "message" }.
async function toApiError(res: Response): Promise<ApiError> {
  let message = res.statusText
  let fields: Record<string, string[]> | undefined

  try {
    const data = (await res.json()) as { error?: unknown }
    const err = data.error
    if (typeof err === "string") {
      message = err
    } else if (err && typeof err === "object") {
      const shaped = err as { message?: string; fields?: Record<string, string[]> }
      if (shaped.message) message = shaped.message
      fields = shaped.fields
    }
  } catch {
    // Non-JSON error body — fall back to the status text.
  }

  return new ApiError(res.status, message, fields)
}
