import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Download, FileText, ImageIcon, Paperclip, Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { MAX_ATTACHMENT_BYTES } from '@cadence/types'
import { ApiError } from '../../lib/api'
import { qk } from '../../lib/query-keys'
import { cn } from '../../lib/utils'
import { useSession } from '../../hooks/use-session'
import { useProjectMembers } from '../projects/team-queries'
import {
  useAttachments,
  useDeleteAttachment,
  uploadAttachment,
  type Attachment,
} from './attachment-hooks'
import { Button } from '../../components/ui/button'
import { Progress } from '../../components/ui/progress'
import { Skeleton } from '../../components/ui/skeleton'

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i++
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[i]}`
}

// Cloudinary returns http(s) URLs; when storage isn't configured the API returns a
// stub:// placeholder, which we can't link to or preview.
const isLinkable = (url: string) => /^https?:\/\//.test(url)

type Upload = { id: string; name: string; percent: number; error?: string }

export function Attachments({ projectId, taskId }: { projectId: string; taskId: string }) {
  const { data: session } = useSession()
  const { data: members } = useProjectMembers(projectId)
  const { data: attachments, isPending } = useAttachments(projectId, taskId)
  const del = useDeleteAttachment(projectId, taskId)
  const queryClient = useQueryClient()

  const [uploads, setUploads] = useState<Upload[]>([])
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const myRole = members?.find((m) => m.userId === session?.user.id)?.role

  function patchUpload(id: string, patch: Partial<Upload>) {
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)))
  }

  async function startUpload(file: File) {
    if (file.size > MAX_ATTACHMENT_BYTES) {
      toast.error(`${file.name} is larger than ${formatBytes(MAX_ATTACHMENT_BYTES)}`)
      return
    }
    const id = crypto.randomUUID()
    setUploads((prev) => [...prev, { id, name: file.name, percent: 0 }])
    try {
      await uploadAttachment({
        projectId,
        taskId,
        file,
        onProgress: (percent) => patchUpload(id, { percent }),
      })
      // Drop the finished row and let the refetched list show the new attachment.
      setUploads((prev) => prev.filter((u) => u.id !== id))
      await queryClient.invalidateQueries({
        queryKey: qk.project(projectId).task(taskId).attachments,
      })
    } catch (e) {
      const message = e instanceof ApiError ? e.message : 'Upload failed'
      patchUpload(id, { error: message })
      toast.error(message)
    }
  }

  function onFiles(files: FileList | null) {
    if (!files) return
    for (const file of Array.from(files)) startUpload(file)
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-medium">Attachments</h2>
        <div className="flex-1" />
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            onFiles(e.target.files)
            e.target.value = '' // allow re-selecting the same file
          }}
        />
        <Button size="sm" variant="secondary" onClick={() => inputRef.current?.click()}>
          <Upload data-icon="inline-start" />
          Upload
        </Button>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          onFiles(e.dataTransfer.files)
        }}
        className={cn(
          'rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground transition-colors',
          dragging && 'border-primary bg-muted/50',
        )}
      >
        Drop files here, or use Upload. Max {formatBytes(MAX_ATTACHMENT_BYTES)} each.
      </div>

      {uploads.map((u) => (
        <div key={u.id} className="flex flex-col gap-1 rounded-lg border p-2">
          <div className="flex items-center gap-2 text-sm">
            <Paperclip className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{u.name}</span>
            <span className="ml-auto text-xs text-muted-foreground">
              {u.error ? 'Failed' : `${u.percent}%`}
            </span>
            <button
              type="button"
              aria-label="Dismiss"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setUploads((prev) => prev.filter((x) => x.id !== u.id))}
            >
              <X className="size-4" />
            </button>
          </div>
          {!u.error && <Progress value={u.percent} className="h-1" />}
          {u.error && <p className="text-xs text-destructive">{u.error}</p>}
        </div>
      ))}

      {isPending ? (
        <Skeleton className="h-12" />
      ) : attachments && attachments.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {attachments.map((file) => (
            <AttachmentRow
              key={file.id}
              file={file}
              canDelete={file.uploaderId === session?.user.id || myRole === 'lead'}
              onDelete={() =>
                del.mutate(file.id, {
                  onError: (e) =>
                    toast.error(e instanceof ApiError ? e.message : 'Could not delete attachment'),
                })
              }
            />
          ))}
        </ul>
      ) : (
        uploads.length === 0 && <p className="text-sm text-muted-foreground">No attachments.</p>
      )}
    </section>
  )
}

function AttachmentRow({
  file,
  canDelete,
  onDelete,
}: {
  file: Attachment
  canDelete: boolean
  onDelete: () => void
}) {
  const isImage = file.mime.startsWith('image/') && isLinkable(file.url)

  return (
    <li className="flex items-center gap-3 rounded-lg border p-2">
      <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">
        {isImage ? (
          <img src={file.url} alt="" className="size-full object-cover" />
        ) : file.mime.startsWith('image/') ? (
          <ImageIcon className="size-5 text-muted-foreground" />
        ) : (
          <FileText className="size-5 text-muted-foreground" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{file.filename}</span>
        <span className="text-xs text-muted-foreground">{formatBytes(file.size)}</span>
      </div>
      {isLinkable(file.url) ? (
        <a
          href={file.url}
          target="_blank"
          rel="noreferrer"
          download={file.filename}
          className="text-muted-foreground hover:text-foreground"
          aria-label={`Download ${file.filename}`}
        >
          <Download className="size-4" />
        </a>
      ) : (
        <span className="text-xs text-muted-foreground" title="Storage not configured">
          unavailable
        </span>
      )}
      {canDelete && (
        <button
          type="button"
          aria-label={`Delete ${file.filename}`}
          className="text-muted-foreground hover:text-destructive"
          onClick={onDelete}
        >
          <X className="size-4" />
        </button>
      )}
    </li>
  )
}
