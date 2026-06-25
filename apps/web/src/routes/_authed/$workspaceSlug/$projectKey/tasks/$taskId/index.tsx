import { createFileRoute, redirect } from '@tanstack/react-router'

// The task detail is now a drawer driven by the `?task=` search param on the
// project route. This standalone path is kept only for old/deep links: redirect
// to the board with the param so the drawer opens over it.
export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/tasks/$taskId/')({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: '/$workspaceSlug/$projectKey/board',
      params: { workspaceSlug: params.workspaceSlug, projectKey: params.projectKey },
      search: { task: params.taskId },
    })
  },
})
