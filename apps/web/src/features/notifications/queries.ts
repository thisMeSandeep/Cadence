import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { NotificationData, NotificationType } from "@cadence/types"
import { apiFetch } from "../../lib/api"
import { qk } from "../../lib/query-keys"

export type Notification = {
  id: string
  userId: string
  type: NotificationType
  data: NotificationData
  readAt: string | null
  createdAt: string
}

// The current user's notifications, newest first (the API caps the list).
export function useNotifications() {
  return useQuery({
    queryKey: qk.notifications,
    queryFn: () => apiFetch<Notification[]>("/notifications"),
  })
}

export function unreadCount(list: Notification[] | undefined) {
  return list ? list.filter((n) => !n.readAt).length : 0
}

// Mark one read. Optimistic: stamp readAt so the count drops immediately.
export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<Notification>(`/notifications/${id}/read`, { method: "POST" }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: qk.notifications })
      const previous = queryClient.getQueryData<Notification[]>(qk.notifications)
      const now = new Date().toISOString()
      queryClient.setQueryData<Notification[]>(qk.notifications, (list) =>
        list?.map((n) => (n.id === id && !n.readAt ? { ...n, readAt: now } : n)),
      )
      return { previous }
    },
    onError: (_e, _id, ctx) => {
      if (ctx) queryClient.setQueryData(qk.notifications, ctx.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.notifications }),
  })
}

// Mark every unread notification read in one go.
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiFetch<{ updated: number }>("/notifications/read-all", { method: "POST" }),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: qk.notifications })
      const previous = queryClient.getQueryData<Notification[]>(qk.notifications)
      const now = new Date().toISOString()
      queryClient.setQueryData<Notification[]>(qk.notifications, (list) =>
        list?.map((n) => (n.readAt ? n : { ...n, readAt: now })),
      )
      return { previous }
    },
    onError: (_e, _v, ctx) => {
      if (ctx) queryClient.setQueryData(qk.notifications, ctx.previous)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.notifications }),
  })
}
