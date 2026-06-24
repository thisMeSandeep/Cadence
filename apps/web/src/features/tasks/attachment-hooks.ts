import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../lib/api'
import { env } from '../../lib/env'
import { qk } from '../../lib/query-keys'

export type Attachment = {
  id: string
  taskId: string
  uploaderId: string | null
  url: string
  publicId: string
  filename: string
  size: number
  mime: string
  createdAt: string
}

export function useAttachments(projectId: string, taskId: string) {
  return useQuery({
    queryKey: qk.project(projectId).task(taskId).attachments,
    queryFn: () =>
      // apiFetch would work here, but we keep the whole feature on one client path.
      request<Attachment[]>('GET', `/projects/${projectId}/tasks/${taskId}/attachments`),
    enabled: Boolean(projectId && taskId),
  })
}

export function useDeleteAttachment(projectId: string, taskId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (attachmentId: string) =>
      request<void>('DELETE', `/projects/${projectId}/tasks/${taskId}/attachments/${attachmentId}`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: qk.project(projectId).task(taskId).attachments }),
  })
}

// Upload via XHR (not fetch) so we get real upload-progress events. Posts the file
// as multipart/form-data under the "file" field the API expects.
export function uploadAttachment(opts: {
  projectId: string
  taskId: string
  file: File
  onProgress?: (percent: number) => void
}): Promise<Attachment> {
  const { projectId, taskId, file, onProgress } = opts
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${env.apiUrl}/projects/${projectId}/tasks/${taskId}/attachments`)
    xhr.withCredentials = true
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(JSON.parse(xhr.responseText) as Attachment)
      } else {
        reject(errorFromXhr(xhr))
      }
    }
    xhr.onerror = () => reject(new ApiError(0, 'Network error during upload'))
    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })
}

// A tiny fetch wrapper matching apiFetch's behavior, used for the non-upload calls
// so the whole attachments feature shares one error shape (ApiError).
async function request<T>(method: string, path: string): Promise<T> {
  const res = await fetch(`${env.apiUrl}${path}`, { method, credentials: 'include' })
  if (!res.ok) throw await errorFromResponse(res)
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

function errorFromXhr(xhr: XMLHttpRequest): ApiError {
  let message = xhr.statusText
  let fields: Record<string, string[]> | undefined
  try {
    const err = (JSON.parse(xhr.responseText) as { error?: unknown }).error
    if (typeof err === 'string') message = err
    else if (err && typeof err === 'object') {
      const shaped = err as { message?: string; fields?: Record<string, string[]> }
      if (shaped.message) message = shaped.message
      fields = shaped.fields
    }
  } catch {
    // Non-JSON body — keep the status text.
  }
  return new ApiError(xhr.status, message, fields)
}

async function errorFromResponse(res: Response): Promise<ApiError> {
  let message = res.statusText
  try {
    const err = ((await res.json()) as { error?: unknown }).error
    if (typeof err === 'string') message = err
    else if (err && typeof err === 'object' && 'message' in err) message = String(err.message)
  } catch {
    // ignore
  }
  return new ApiError(res.status, message)
}
