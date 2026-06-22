import { Hono } from "hono";
import { isAIConfigured } from "../ai/client";
import { requireAuth } from "../middleware/session";
import type { AppVariables } from "../middleware/session";

// Mounted at /ai — every AI endpoint is authenticated. The actual generation endpoints (task
// writer, planner, digests, ...) are added in later steps; this is the shared, guarded group.
export const aiRoutes = new Hono<{ Variables: AppVariables }>();

aiRoutes.use("*", requireAuth);

// Whether AI features are usable on this deployment (an API key is configured). Lets the web app
// hide AI affordances when unconfigured instead of having calls fail with a 503.
aiRoutes.get("/status", (c) => c.json({ configured: isAIConfigured() }));
