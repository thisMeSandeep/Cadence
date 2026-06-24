// Deterministic accent classes + monogram for entity tiles (projects,
// workspaces). Same seed always maps to the same color, so each entity reads
// distinctly at a glance without storing a color per row.
const ACCENTS = [
  "bg-violet-500/15 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300",
  "bg-blue-500/15 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300",
  "bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300",
  "bg-amber-500/15 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300",
  "bg-rose-500/15 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300",
  "bg-cyan-500/15 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-300",
] as const;

export function accentClass(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return ACCENTS[hash % ACCENTS.length];
}

export function monogram(value: string) {
  const parts = value.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return value.slice(0, 2).toUpperCase();
}
