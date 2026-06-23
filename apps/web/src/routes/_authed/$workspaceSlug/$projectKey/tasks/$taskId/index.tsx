import { createFileRoute } from '@tanstack/react-router'
import { TaskDetail } from '../../../../../../features/tasks/task-detail'

export const Route = createFileRoute('/_authed/$workspaceSlug/$projectKey/tasks/$taskId/')({
  component: RouteComponent,
})

function RouteComponent() {
  const { workspaceSlug, projectKey, taskId } = Route.useParams()
  return <TaskDetail workspaceSlug={workspaceSlug} projectKey={projectKey} taskId={taskId} />
}
