import { createFileRoute } from '@tanstack/react-router'
import { WorkspacesHome } from '../../../features/workspaces/workspaces-home'

export const Route = createFileRoute('/_authed/home/')({ component: WorkspacesHome })
