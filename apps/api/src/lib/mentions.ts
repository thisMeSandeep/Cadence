// Mentions are written as @[Display Name](userId) in a comment body. Returns the unique
// user ids referenced. Resolving them to real project members happens against the DB.
const MENTION = /@\[[^\]]*\]\(([^)]+)\)/g;

export function parseMentions(body: string): string[] {
  const ids = new Set<string>();
  for (const match of body.matchAll(MENTION)) {
    if (match[1]) ids.add(match[1]);
  }
  return [...ids];
}
