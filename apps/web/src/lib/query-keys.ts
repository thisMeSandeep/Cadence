// One place for every query key. Keys are hierarchical so invalidating a parent
// (e.g. a project's tasks) also invalidates everything nested under it — and the
// nesting mirrors the API's URL shape (/projects/:id/tasks/:id/comments).
//
// Filters are tightened to a real schema when the board lands; until then a
// serializable record is enough to key distinct task lists apart.
type TaskFilters = Record<string, unknown>

export const qk = {
  me: ["me"] as const,
  myTasks: ["me", "tasks"] as const,
  profile: ["profile", "me"] as const,
  userProfile: (userId: string) => ["profile", userId] as const,
  notifications: ["notifications"] as const,
  workspaces: ["workspaces"] as const,
  aiStatus: ["ai", "status"] as const,
  authProviders: ["auth", "providers"] as const,

  workspace: (workspaceId: string) => ({
    detail: ["workspaces", workspaceId] as const,
    projects: ["workspaces", workspaceId, "projects"] as const,
    members: ["workspaces", workspaceId, "members"] as const,
    invitations: ["workspaces", workspaceId, "invitations"] as const,
  }),

  project: (projectId: string) => ({
    detail: ["projects", projectId] as const,
    members: ["projects", projectId, "members"] as const,
    sprints: ["projects", projectId, "sprints"] as const,
    backlog: ["projects", projectId, "backlog"] as const,
    risks: ["projects", projectId, "risks"] as const,
    sprintTasks: (sprintId: string) =>
      ["projects", projectId, "sprints", sprintId, "tasks"] as const,
    tasks: (filters?: TaskFilters) =>
      filters
        ? (["projects", projectId, "tasks", filters] as const)
        : (["projects", projectId, "tasks"] as const),

    task: (taskId: string) => ({
      detail: ["projects", projectId, "tasks", taskId] as const,
      subtasks: ["projects", projectId, "tasks", taskId, "subtasks"] as const,
      relations: ["projects", projectId, "tasks", taskId, "relations"] as const,
      comments: ["projects", projectId, "tasks", taskId, "comments"] as const,
      attachments: ["projects", projectId, "tasks", taskId, "attachments"] as const,
      activity: ["projects", projectId, "tasks", taskId, "activity"] as const,
    }),
  }),
} as const
