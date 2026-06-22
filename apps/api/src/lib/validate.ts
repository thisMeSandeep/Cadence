import { zValidator } from "@hono/zod-validator";
import type { ZodType } from "zod";

// The minimal shape of a Zod error we need — satisfied by both the full ZodError and the
// core error the validator hook hands us.
type ZodErrorLike = {
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>;
};

// Turn a Zod error into { field: [messages] }, used in the 422 response.
export function formatZodError(error: ZodErrorLike): Record<string, string[]> {
  const fields: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    (fields[key] ??= []).push(issue.message);
  }
  return fields;
}

// Validate one part of the request against a Zod schema. On failure, returns 422 in the
// standard error shape. On success, the parsed value is available via c.req.valid(target).
export function validate<T extends ZodType>(
  target: "json" | "query" | "param",
  schema: T,
) {
  return zValidator(target, schema, (result, c) => {
    if (!result.success) {
      return c.json(
        { error: { message: "Validation failed", fields: formatZodError(result.error) } },
        422,
      );
    }
  });
}
