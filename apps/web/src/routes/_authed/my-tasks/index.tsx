import { createFileRoute } from '@tanstack/react-router'
import { MyTasks } from '../../../features/my-tasks/my-tasks'

export const Route = createFileRoute('/_authed/my-tasks/')({ component: MyTasks })
