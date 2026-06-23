import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/')({
  beforeLoad: ({ params }) => {
    throw redirect({ to: '/$workspaceSlug/$projectKey/board', params })
  },
})
