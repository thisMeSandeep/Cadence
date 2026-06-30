import { useMemo } from 'react'
import { Link } from '@tanstack/react-router'
import { Icon } from '@iconify/react'
import { useMyTasks, type MyTask } from './queries'
import { TaskCard } from '../tasks/task-card'
import { EmptyState } from '../../components/empty-state'
import { Skeleton } from '../../components/ui/skeleton'
import { BackButton } from '../../components/custom-components/back-button'

type ProjectGroup = {
  workspaceSlug: string
  projectKey: string
  projectName: string
  tasks: MyTask[]
}

function groupByProject(tasks: MyTask[]): ProjectGroup[] {
  const groups = new Map<string, ProjectGroup>()
  for (const task of tasks) {
    const key = `${task.workspaceSlug}/${task.projectKey}`
    let group = groups.get(key)
    if (!group) {
      group = {
        workspaceSlug: task.workspaceSlug,
        projectKey: task.projectKey,
        projectName: task.projectName,
        tasks: [],
      }
      groups.set(key, group)
    }
    group.tasks.push(task)
  }
  return [...groups.values()]
}

export function MyTasks() {
  const { data: tasks, isPending } = useMyTasks()
  const groups = useMemo(() => groupByProject(tasks ?? []), [tasks])

  if (isPending) {
    return <Skeleton className="m-6 h-64" />
  }

  if (!tasks?.length) {
    return (
      <div className="flex min-h-[60vh] flex-col p-6">
        <BackButton />
        <div className="flex flex-1 items-stretch">
          <EmptyState
            variant="no-task"
            title="Nothing assigned to you"
            description="Tasks assigned to you across all your projects will appear here."
          />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      <BackButton className="-mb-4" />
      <h1 className="flex items-center gap-2 text-lg font-semibold">
        <Icon icon="fluent-emoji-flat:bullseye" className="size-6 shrink-0" />
        My Tasks
      </h1>
      {groups.map((group) => (
        <section key={`${group.workspaceSlug}/${group.projectKey}`} className="flex flex-col gap-3">
          <Link
            to="/$workspaceSlug/$projectKey/board"
            params={{ workspaceSlug: group.workspaceSlug, projectKey: group.projectKey }}
            className="flex items-baseline gap-2 hover:underline"
          >
            <h2 className="text-sm font-medium">{group.projectName}</h2>
            <span className="text-xs text-muted-foreground">{group.projectKey}</span>
          </Link>
          <div className="grid gap-2 sm:grid-cols-2">
            {group.tasks.map((task) => (
              <Link
                key={task.id}
                to="/$workspaceSlug/$projectKey/board"
                params={{
                  workspaceSlug: group.workspaceSlug,
                  projectKey: group.projectKey,
                }}
                search={{ task: task.id }}
              >
                {/* Assignee is omitted — every task here is assigned to the viewer. */}
                <TaskCard task={task} className="transition-colors hover:border-primary" />
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
