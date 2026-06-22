import type { ContentfulStatusCode } from "hono/utils/http-status";

// Throw this from anywhere to return a specific status and message.
// The error handler (middleware/error.ts) turns it into the standard error response.
export class HttpError extends Error {
  status: ContentfulStatusCode;

  constructor(status: ContentfulStatusCode, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}
