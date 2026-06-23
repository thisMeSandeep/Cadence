import type { Priority, TaskSize, TaskStatus } from '@cadence/types'
import { Badge } from '../../components/ui/badge'

// Record<Enum, …> makes these exhaustive: drop an enum value and the type errors.
const STATUS_LABELS: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  todo: 'To do',
  in_progress: 'In progress',
  in_review: 'In review',
  done: 'Done',
}

const PRIORITY_LABELS: Record<Priority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

// Priority maps to existing badge variants only (no undefined color tokens):
// critical reads as destructive, the rest step down in emphasis.
const PRIORITY_VARIANT: Record<Priority, 'destructive' | 'default' | 'secondary' | 'outline'> = {
  critical: 'destructive',
  high: 'default',
  medium: 'secondary',
  low: 'outline',
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <Badge variant="secondary">{STATUS_LABELS[status]}</Badge>
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return <Badge variant={PRIORITY_VARIANT[priority]}>{PRIORITY_LABELS[priority]}</Badge>
}

export function SizeBadge({ size }: { size: TaskSize }) {
  return <Badge variant="outline">{size}</Badge>
}
