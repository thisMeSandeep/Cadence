import { useMemo } from "react"
import { useQueries } from "@tanstack/react-query"
import { useWorkspaces } from "../workspaces/queries"
import { projectsQueryOptions, type Project } from "../projects/queries"
import type { Notification } from "./queries"

// Where a notification links to. A discriminated shape so the item can render a
// strongly-typed <Link> per kind; null when we can't resolve it (e.g. the project
// lives in a workspace whose projects aren't loaded).
export type NotificationTarget =
  | { kind: "task"; workspaceSlug: string; projectKey: string; taskId: string }
  | { kind: "sprint"; workspaceSlug: string; projectKey: string; sprintId: string }
  | { kind: "members"; workspaceSlug: string }
  | null

// Build a projectId -> { workspaceSlug, projectKey } index across every workspace,
// so a notification (which only carries ids) can be turned into a deep link.
export function useNotificationTarget() {
  const { data: workspaces } = useWorkspaces()
  const projectQueries = useQueries({
    queries: (workspaces ?? []).map((w) => projectsQueryOptions(w.id)),
  })

  const index = useMemo(() => {
    const byProject = new Map<string, { workspaceSlug: string; projectKey: string }>()
    const slugByWorkspace = new Map<string, string>()
    workspaces?.forEach((w, i) => {
      slugByWorkspace.set(w.id, w.slug)
      const projects = projectQueries[i]?.data as Project[] | undefined
      projects?.forEach((p) =>
        byProject.set(p.id, { workspaceSlug: w.slug, projectKey: p.key }),
      )
    })
    return { byProject, slugByWorkspace }
  }, [workspaces, projectQueries])

  return useMemo(
    () =>
      function targetFor(n: Notification): NotificationTarget {
        const { projectId, taskId, sprintId, workspaceId } = n.data

        if (n.type === "invitation") {
          const slug = workspaceId && index.slugByWorkspace.get(workspaceId)
          return slug ? { kind: "members", workspaceSlug: slug } : null
        }

        const project = projectId ? index.byProject.get(projectId) : undefined
        if (!project) return null

        if (n.type === "sprint_started" && sprintId) {
          return { kind: "sprint", ...project, sprintId }
        }
        if (taskId) {
          return { kind: "task", ...project, taskId }
        }
        return null
      },
    [index],
  )
}
