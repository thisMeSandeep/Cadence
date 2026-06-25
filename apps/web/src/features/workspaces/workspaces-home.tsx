import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight, Check, ChevronDown, LayoutGrid, List, Plus } from 'lucide-react'
import { useWorkspaces, type Workspace } from './queries'
import { CreateWorkspaceDialog } from './create-workspace-dialog'
import { Button } from '../../components/ui/button'
import noWorkspaceArt from '../../assets/empty-state/no-workspace-empty-state.png'
import { Skeleton } from '../../components/ui/skeleton'
import { Badge } from '../../components/ui/badge'
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../../components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu'
import { ToggleGroup, ToggleGroupItem } from '../../components/ui/toggle-group'
import { accentClass, monogram } from '../../lib/accent'
import { timeAgo } from '../../lib/time'
import { cn } from '../../lib/utils'

type ViewMode = 'grid' | 'list'
type SortKey = 'updated' | 'created' | 'name'

const SORT_LABELS: Record<SortKey, string> = {
  updated: 'Recently updated',
  created: 'Recently created',
  name: 'Name',
}

const VIEW_KEY = 'cadence:workspaces-view'

export function WorkspacesHome() {
  const { data: workspaces, isPending } = useWorkspaces()
  const [view, setView] = useView()
  const [sort, setSort] = useState<SortKey>('updated')

  const sorted = useMemo(() => sortWorkspaces(workspaces, sort), [workspaces, sort])

  if (isPending) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <Skeleton className="h-9 w-48" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    )
  }

  if (!workspaces?.length) {
    // The illustration already carries the "No workspaces yet." copy, so we don't
    // repeat it as a heading — just the artwork and the call to action.
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-4xl flex-col items-center justify-center gap-6 p-6 text-center">
        <img
          src={noWorkspaceArt}
          alt="No workspaces yet"
          className="w-72 max-w-full"
        />
        <CreateWorkspaceDialog>
          <Button>
            <Plus data-icon="inline-start" />
            Create workspace
          </Button>
        </CreateWorkspaceDialog>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Workspaces</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage and switch between your workspaces.
          </p>
        </div>
        <CreateWorkspaceDialog>
          <Button>
            <Plus data-icon="inline-start" />
            New workspace
          </Button>
        </CreateWorkspaceDialog>
      </div>

      <div className="mt-8 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {workspaces.length} {workspaces.length === 1 ? 'workspace' : 'workspaces'}
        </p>
        <div className="flex items-center gap-2">
          <SortMenu sort={sort} onChange={setSort} />
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(v) => v && setView(v as ViewMode)}
            variant="outline"
            size="sm"
            aria-label="View"
          >
            <ToggleGroupItem value="grid" aria-label="Grid view">
              <LayoutGrid className="size-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List view">
              <List className="size-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      {view === 'grid' ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {sorted.map((w) => (
            <WorkspaceCard key={w.id} workspace={w} />
          ))}
        </div>
      ) : (
        <ul className="mt-4 overflow-hidden rounded-lg border divide-y">
          {sorted.map((w) => (
            <WorkspaceRow key={w.id} workspace={w} />
          ))}
        </ul>
      )}
    </div>
  )
}

function SortMenu({ sort, onChange }: { sort: SortKey; onChange: (s: SortKey) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="font-normal text-muted-foreground">
          {SORT_LABELS[sort]}
          <ChevronDown data-icon="inline-end" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {(Object.keys(SORT_LABELS) as SortKey[]).map((key) => (
          <DropdownMenuItem key={key} onSelect={() => onChange(key)}>
            <span className="flex-1">{SORT_LABELS[key]}</span>
            {sort === key && <Check className="size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function WorkspaceCard({ workspace: w }: { workspace: Workspace }) {
  return (
    <Link
      to="/$workspaceSlug"
      params={{ workspaceSlug: w.slug }}
      className="group block"
    >
      <Card className="h-full gap-0 transition-[transform,box-shadow] [transition-duration:var(--duration-base)] hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/40">
        <CardHeader>
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-lg text-sm font-semibold',
                accentClass(w.slug),
              )}
            >
              {monogram(w.name)}
            </span>
            <div className="min-w-0 flex-1">
              <CardTitle className="truncate">{w.name}</CardTitle>
              <span className="mt-1 inline-block font-mono text-[11px] text-muted-foreground">
                /{w.slug}
              </span>
            </div>
            <ArrowUpRight className="size-4 shrink-0 -translate-y-0.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          {w.description && (
            <CardDescription className="mt-3 line-clamp-2">
              {w.description}
            </CardDescription>
          )}
        </CardHeader>
        <CardFooter className="mt-4 items-center justify-between border-t pt-4">
          <Badge variant="secondary" className="font-normal capitalize">
            {w.role}
          </Badge>
          <span className="text-xs text-muted-foreground">
            Updated {timeAgo(w.updatedAt)}
          </span>
        </CardFooter>
      </Card>
    </Link>
  )
}

function WorkspaceRow({ workspace: w }: { workspace: Workspace }) {
  return (
    <li>
      <Link
        to="/$workspaceSlug"
        params={{ workspaceSlug: w.slug }}
        className="group flex items-center gap-3 bg-card px-4 py-3 transition-colors hover:bg-accent/50"
      >
        <span
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-lg text-sm font-semibold',
            accentClass(w.slug),
          )}
        >
          {monogram(w.name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium">{w.name}</span>
            <span className="font-mono text-[11px] text-muted-foreground">/{w.slug}</span>
          </div>
          {w.description && (
            <p className="truncate text-xs text-muted-foreground">{w.description}</p>
          )}
        </div>
        <Badge variant="secondary" className="hidden font-normal capitalize sm:inline-flex">
          {w.role}
        </Badge>
        <span className="hidden w-32 shrink-0 text-right text-xs text-muted-foreground md:inline">
          Updated {timeAgo(w.updatedAt)}
        </span>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </Link>
    </li>
  )
}

// Returns a new sorted array; never mutates the query cache's array.
function sortWorkspaces(workspaces: Workspace[] | undefined, sort: SortKey) {
  if (!workspaces) return []
  const copy = [...workspaces]
  if (sort === 'name') return copy.sort((a, b) => a.name.localeCompare(b.name))
  const field = sort === 'created' ? 'createdAt' : 'updatedAt'
  return copy.sort((a, b) => new Date(b[field]).getTime() - new Date(a[field]).getTime())
}

// Persisted so the layout choice sticks across visits.
function useView() {
  const [view, setView] = useState<ViewMode>(
    () => (localStorage.getItem(VIEW_KEY) as ViewMode) || 'grid',
  )
  useEffect(() => {
    localStorage.setItem(VIEW_KEY, view)
  }, [view])
  return [view, setView] as const
}
