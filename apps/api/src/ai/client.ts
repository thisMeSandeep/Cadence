
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, streamText, Output } from "ai";
import type { z } from "zod";
import { env } from "../config/env";
import { HttpError } from "../lib/http-error";

// The one place the AI provider is configured (Vercel AI SDK + Google Gemini), server-side only.
// Env-gated like email/storage: without a key the provider is null and helpers return a clear
// 503, so the rest of the app runs unaffected. The provider-agnostic SDK means a self-hoster can
// swap to another model by changing this file alone.
const provider = env.GOOGLE_GENERATIVE_AI_API_KEY
  ? createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY })
  : null;

export function isAIConfigured(): boolean {
  return provider !== null;
}

function model() {
  if (!provider) throw new HttpError(503, "AI is not configured");
  return provider(env.GOOGLE_AI_MODEL);
}

// Free-form text generation. Used by the description expander and digests.
export async function generateAIText(opts: { system?: string; prompt: string }): Promise<string> {
  const { text } = await generateText({
    model: model(),
    system: opts.system,
    prompt: opts.prompt,
  });
  return text;
}

// Schema-constrained generation. Used wherever an endpoint needs structured output (e.g. the task
// writer's title + description + acceptance criteria, the sprint planner's task selection).
export async function generateAIObject<T>(opts: {
  system?: string;
  prompt: string;
  schema: z.ZodType<T>;
}): Promise<T> {
  const { output } = await generateText({
    model: model(),
    system: opts.system,
    prompt: opts.prompt,
    output: Output.object({ schema: opts.schema }),
  });
  return output;
}

// Streamed text, for endpoints that send tokens to the client as they arrive. Returns a standard
// streaming Response a route can return directly.
export function streamAIText(opts: { system?: string; prompt: string }): Response {
  return streamText({ model: model(), system: opts.system, prompt: opts.prompt }).toTextStreamResponse();
}
