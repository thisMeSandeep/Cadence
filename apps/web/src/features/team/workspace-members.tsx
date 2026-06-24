import { Link } from '@tanstack/react-router'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import type { WorkspaceRole } from '@cadence/types'
import { ApiError } from '../../lib/api'
import { useSession } from '../../hooks/use-session'
import { useWorkspaces } from '../workspaces/queries'
import {
  type Invitation,
  type Member,
  usePendingInvitations,
  useRemoveMember,
  useRevokeInvitation,
  useUpdateMemberRole,
  useWorkspaceMembers,
} from './queries'
import { InviteMemberDialog } from './invite-member-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '../../components/ui/avatar'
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

function initials(value: string) {
  const parts = value.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return value.slice(0, 2).toUpperCase()
}

function apiMessage(e: unknown, fallback: string) {
  return e instanceof ApiError ? e.message : fallback
}

export function WorkspaceMembers({ workspaceSlug }: { workspaceSlug: string }) {
  const { data: session } = useSession()
  const { data: workspaces, isPending: workspacesPending } = useWorkspaces()
  const ws = workspaces?.find((w) => w.slug === workspaceSlug)

  const { data: members, isPending: membersPending } = useWorkspaceMembers(ws?.id ?? '')
  const isAdmin = ws?.role === 'admin'
  const { data: invitations } = usePendingInvitations(ws?.id ?? '', Boolean(ws && isAdmin))

  if (workspacesPending) {
    return <Skeleton className="m-6 h-64" />
  }
  if (!ws) {
    return <p className="p-6 text-sm text-muted-foreground">Workspace not found.</p>
  }

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-lg font-semibold">Members</h1>
        {isAdmin && (
          <InviteMemberDialog workspaceId={ws.id}>
            <Button>
              <Plus data-icon="inline-start" />
              Invite member
            </Button>
          </InviteMemberDialog>
        )}
      </div>

      {membersPending ? (
        <Skeleton className="h-40" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Role</TableHead>
              {isAdmin && <TableHead className="w-0" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {members?.map((m) => (
              <MemberRow
                key={m.userId}
                member={m}
                workspaceId={ws.id}
                isOwner={m.userId === ws.ownerId}
                isSelf={m.userId === session?.user.id}
                canManage={isAdmin}
              />
            ))}
          </TableBody>
        </Table>
      )}

      {isAdmin && invitations && invitations.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">Pending invitations</h2>
          <Table>
            <TableBody>
              {invitations.map((inv) => (
                <InvitationRow key={inv.id} invitation={inv} workspaceId={ws.id} />
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

function MemberRow({
  member,
  workspaceId,
  isOwner,
  isSelf,
  canManage,
}: {
  member: Member
  workspaceId: string
  isOwner: boolean
  isSelf: boolean
  canManage: boolean
}) {
  const updateRole = useUpdateMemberRole(workspaceId)
  const remove = useRemoveMember(workspaceId)
  // The owner's role is fixed; an admin shouldn't act on their own row either.
  const editable = canManage && !isOwner && !isSelf

  return (
    <TableRow>
      <TableCell>
        <Link
          to="/u/$userId"
          params={{ userId: member.userId }}
          className="-m-1 flex items-center gap-3 rounded-md p-1 transition-colors hover:bg-muted"
        >
          <Avatar className="size-8">
            {member.image && <AvatarImage src={member.image} alt="" />}
            <AvatarFallback>{initials(member.name || member.email)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="truncate font-medium">{member.name}</div>
            <div className="truncate text-xs text-muted-foreground">{member.email}</div>
          </div>
        </Link>
      </TableCell>
      <TableCell>
        {isOwner ? (
          <Badge variant="secondary">Owner</Badge>
        ) : editable ? (
          <Select
            value={member.role}
            onValueChange={(role) =>
              updateRole.mutate(
                { userId: member.userId, role: role as WorkspaceRole },
                {
                  onSuccess: () => toast.success('Role updated'),
                  onError: (e) => toast.error(apiMessage(e, 'Could not update role')),
                },
              )
            }
          >
            <SelectTrigger size="sm" className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="member">Member</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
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
          {editable && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`Remove ${member.name}`}>
                  <Trash2 />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remove {member.name}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    They'll lose access to this workspace. This can't be undone.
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
          )}
        </TableCell>
      )}
    </TableRow>
  )
}

function InvitationRow({
  invitation,
  workspaceId,
}: {
  invitation: Invitation
  workspaceId: string
}) {
  const revoke = useRevokeInvitation(workspaceId)
  return (
    <TableRow>
      <TableCell>
        <div className="truncate">{invitation.email}</div>
        <div className="text-xs text-muted-foreground">Invited as {invitation.role}</div>
      </TableCell>
      <TableCell className="text-right">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm">
              Revoke
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Revoke invitation?</AlertDialogTitle>
              <AlertDialogDescription>
                The link sent to {invitation.email} will stop working.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  revoke.mutate(invitation.id, {
                    onSuccess: () => toast.success('Invitation revoked'),
                    onError: (e) => toast.error(apiMessage(e, 'Could not revoke invitation')),
                  })
                }
              >
                Revoke
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TableCell>
    </TableRow>
  )
}
