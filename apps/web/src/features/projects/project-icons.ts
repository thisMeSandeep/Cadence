// The project icon set — the single source of truth. Each project stores only the
// short `id` slug in the database; this config maps it to a concrete Iconify icon
// (the multicolor `fluent-emoji-flat` set). To add or remove a choice, edit this
// array only — nothing else needs to change. Keep `id` stable once shipped, since
// existing rows reference it.
export type ProjectIcon = {
  id: string // stored in the DB (slug)
  label: string // shown in the picker
  icon: string // Iconify name to render
}

export const PROJECT_ICONS: ProjectIcon[] = [
  { id: "rocket", label: "Rocket", icon: "fluent-emoji-flat:rocket" },
  { id: "target", label: "Target", icon: "fluent-emoji-flat:direct-hit" },
  { id: "idea", label: "Idea", icon: "fluent-emoji-flat:light-bulb" },
  { id: "gear", label: "Operations", icon: "fluent-emoji-flat:gear" },
  { id: "package", label: "Package", icon: "fluent-emoji-flat:package" },
  { id: "growth", label: "Growth", icon: "fluent-emoji-flat:chart-increasing" },
  { id: "fire", label: "Hot", icon: "fluent-emoji-flat:fire" },
  { id: "sparkles", label: "Sparkles", icon: "fluent-emoji-flat:sparkles" },
  { id: "build", label: "Build", icon: "fluent-emoji-flat:hammer-and-wrench" },
  { id: "docs", label: "Docs", icon: "fluent-emoji-flat:books" },
  { id: "design", label: "Design", icon: "fluent-emoji-flat:artist-palette" },
  { id: "marketing", label: "Marketing", icon: "fluent-emoji-flat:megaphone" },
  { id: "bugs", label: "Bugs", icon: "fluent-emoji-flat:lady-beetle" },
  { id: "research", label: "Research", icon: "fluent-emoji-flat:test-tube" },
  { id: "web", label: "Web", icon: "fluent-emoji-flat:globe-showing-americas" },
]

// The fallback used when a project has no icon yet (older rows) or an unknown slug.
export const DEFAULT_PROJECT_ICON = PROJECT_ICONS[0]

const BY_ID = new Map(PROJECT_ICONS.map((i) => [i.id, i]))

// Resolve a stored slug to its Iconify name, falling back to the default.
export function projectIconName(id: string | null | undefined): string {
  return (id && BY_ID.get(id)?.icon) || DEFAULT_PROJECT_ICON.icon
}
