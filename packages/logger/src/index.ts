import pino from "pino";

// Read config without assuming a Node environment, so this module also imports cleanly in the browser
// (bundlers swap pino for its built-in browser build, which logs to console).
const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
const level = proc?.env?.LOG_LEVEL ?? "info";
const isProduction = proc?.env?.NODE_ENV === "production";
const isServer = typeof window === "undefined";

// Pretty, human-readable logs in server development; structured JSON everywhere else.
const usePretty = isServer && !isProduction;

export const logger = pino({
  level,
  ...(usePretty
    ? { transport: { target: "pino-pretty", options: { colorize: true } } }
    : {}),
});

// A scoped logger that tags every line with the given context (e.g. request id, module).
export function child(context: Record<string, unknown>) {
  return logger.child(context);
}

export type { Logger } from "pino";
