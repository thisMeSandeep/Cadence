import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { ProjectRole } from '@cadence/types'
import { ApiError } from '../../lib/api'
import { useWorkspaceMembers } from '../team/queries'
import {
  type ProjectMember,
  useAddProjectMember,
  useProjectMembers,
  useRemoveProjectMember,
  useUpdateProjectMemberRole,
} from './team-queries'
import { Avatar, AvatarFallback } from '../../components/ui/avatar'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Skeleton } from '../../components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../../components/ui/alert-dialog'
import {
  Field,
  FieldGroup,
  FieldLabel,
} from '../../components/ui/field'

const ROLES: ProjectRole[] = ['lead', 'developer', 'viewer']

function initials(value: string) {
  const parts = value.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return value.slice(0, 2).toUpperCase()
}

function apiMessage(e: unknown, fallback: string) {
  return e instanceof ApiError ? e.message : fallback
}

export function ProjectMembers({
  projectId,
  workspaceId,
  canManage,
}: {
  projectId: string
  workspaceId: string
  canManage: boolean
}) {
  const { data: members, isPending } = useProjectMembers(projectId)

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-semibold">Members</h2>
        {canManage && (
          <AddProjectMemberDialog projectId={projectId} workspaceId={workspaceId} members={members ?? []} />
        )}
      </div>
      {isPending ? (
        <Skeleton className="h-40" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Role</TableHead>
              {canManage && <TableHead className="w-0" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {members?.map((m) => (
              <ProjectMemberRow key={m.userId} member={m} projectId={projectId} canManage={canManage} />
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  )
}

function ProjectMemberRow({
  member,
  projectId,
  canManage,
}: {
  member: ProjectMember
  projectId: string
  canManage: boolean
}) {
  const updateRole = useUpdateProjectMemberRole(projectId)
  const remove = useRemoveProjectMember(projectId)

  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-3">
          <Avatar className="size-8">
            <AvatarFallback>{initials(member.name || member.email)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate font-medium">{member.name}</div>
            <div className="truncate text-xs text-muted-foreground">{member.email}</div>
          </div>
        </div>
      </TableCell>
      <TableCell>
        {canManage ? (
          <Select
            value={member.role}
            onValueChange={(role) =>
              updateRole.mutate(
                { userId: member.userId, role: role as ProjectRole },
                {
                  onSuccess: () => toast.success('Role updated'),
                  onError: (e) => toast.error(apiMessage(e, 'Could not update role')),
                },
              )
            }
          >
            <SelectTrigger size="sm" className="w-32 capitalize">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r} className="capitalize">
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Badge variant="outline" className="capitalize">
            {member.role}
          </Badge>
        )}
      </TableCell>
      {canManage && (
        <TableCell className="text-right">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={`Remove ${member.name}`}>
                <Trash2 />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Remove {member.name} from the project?</AlertDialogTitle>
                <AlertDialogDescription>
                  They'll lose access to this project's board and tasks.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() =>
                    remove.mutate(member.userId, {
                      onSuccess: () => toast.success('Member removed'),
                      onError: (e) => toast.error(apiMessage(e, 'Could not remove member')),
                    })
                  }
                >
                  Remove
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </TableCell>
      )}
    </TableRow>
  )
}

function AddProjectMemberDialog({
  projectId,
  workspaceId,
  members,
}: {
  projectId: string
  workspaceId: string
  members: ProjectMember[]
}) {
  const [open, setOpen] = useState(false)
  const [userId, setUserId] = useState('')
  const [role, setRole] = useState<ProjectRole>('developer')
  const { data: workspaceMembers } = useWorkspaceMembers(workspaceId)
  const add = useAddProjectMember(projectId)

  // Only workspace members not already on the project can be added.
  const candidates = (workspaceMembers ?? []).filter(
    (wm) => !members.some((pm) => pm.userId === wm.userId),
  )

  function submit() {
    if (!userId) return
    add.mutate(
      { userId, role },
      {
        onSuccess: () => {
          toast.success('Member added')
          setOpen(false)
          setUserId('')
          setRole('developer')
        },
        onError: (e) => toast.error(apiMessage(e, 'Could not add member')),
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus data-icon="inline-start" />
          Add member
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add project member</DialogTitle>
          <DialogDescription>Add a workspace member to this project.</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="member">Member</FieldLabel>
            <Select value={userId} onValueChange={setUserId}>
              <SelectTrigger id="member">
                <SelectValue placeholder={candidates.length ? 'Select a member' : 'No one left to add'} />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((c) => (
                  <SelectItem key={c.userId} value={c.userId}>
                    {c.name} · {c.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="role">Role</FieldLabel>
            <Select value={role} onValueChange={(r) => setRole(r as ProjectRole)}>
              <SelectTrigger id="role" className="capitalize">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r} className="capitalize">
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </FieldGroup>
        <DialogFooter className="mt-6">
          <Button onClick={submit} disabled={!userId || add.isPending}>
            Add member
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
