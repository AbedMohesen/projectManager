import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notificationService, type GetNotificationsParams } from '@/services/notificationService'
import { getEcho } from '@/services/echo'
import { useAuthStore } from '@/stores/authStore'
import type { NotificationItem, NotificationListResponse } from '@/types/notifications'

export const NOTIFICATION_KEYS = {
  all: ['notifications'] as const,
  lists: () => [...NOTIFICATION_KEYS.all, 'list'] as const,
  list: (params?: GetNotificationsParams) => [...NOTIFICATION_KEYS.lists(), params] as const,
  unreadCount: () => [...NOTIFICATION_KEYS.all, 'unread-count'] as const,
}

/**
 * Fetch paginated notifications.
 */
export function useNotifications(params?: GetNotificationsParams) {
  return useQuery({
    queryKey: NOTIFICATION_KEYS.list(params),
    queryFn: () => notificationService.getNotifications(params),
    staleTime: 10_000,
  })
}

/**
 * Fetch unread notifications count.
 */
export function useUnreadNotificationCount() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: NOTIFICATION_KEYS.unreadCount(),
    queryFn: () => notificationService.getUnreadCount(),
    enabled: isAuthenticated,
    refetchInterval: 30_000, // Poll fallback every 30s in case WebSocket reconnects
    staleTime: 5_000,
  })
}

/**
 * Hook to establish real-time WebSocket listening via Laravel Echo.
 */
export function useNotificationSubscription(onNotificationReceived?: (notification: NotificationItem) => void) {
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return

    const echo = getEcho()
    if (!echo) return

    const channelName = `App.Models.User.${user.id}`
    const channel = echo.private(channelName)

    const handleNotification = (event: any) => {
      const notification: NotificationItem = {
        id: event.id,
        user_id: event.user_id,
        translation_key: event.translation_key,
        variables: event.variables || {},
        read_at: event.read_at || null,
        is_read: Boolean(event.read_at),
        created_at: event.created_at || new Date().toISOString(),
        updated_at: event.created_at || new Date().toISOString(),
      }

      // Optimistically update notifications list in React Query cache
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: NOTIFICATION_KEYS.lists() },
        (oldData) => {
          if (!oldData) return oldData
          const exists = oldData.data.some((item) => item.id === notification.id)
          if (exists) return oldData
          return {
            ...oldData,
            data: [notification, ...oldData.data],
            unread_count: (oldData.unread_count ?? 0) + 1,
          }
        }
      )

      // Increment unread count query
      queryClient.setQueryData<number>(NOTIFICATION_KEYS.unreadCount(), (old) => (old ?? 0) + 1)

      // Invalidate to guarantee fresh sync with server
      queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all })

      if (onNotificationReceived) {
        onNotificationReceived(notification)
      }
    }

    // Listen on both standard and custom event names
    channel.listen('NotificationSent', handleNotification)
    channel.listen('.NotificationSent', handleNotification)

    return () => {
      echo.leave(channelName)
    }
  }, [user?.id, isAuthenticated, queryClient, onNotificationReceived])
}

/**
 * Mutation to mark a single notification as read.
 */
export function useMarkAsReadMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: (updatedNotification) => {
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: NOTIFICATION_KEYS.lists() },
        (oldData) => {
          if (!oldData) return oldData
          return {
            ...oldData,
            data: oldData.data.map((item) =>
              item.id === updatedNotification.id ? { ...item, read_at: updatedNotification.read_at, is_read: true } : item
            ),
          }
        }
      )
      queryClient.setQueryData<number>(NOTIFICATION_KEYS.unreadCount(), (old) => Math.max(0, (old ?? 1) - 1))
      queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all })
    },
  })
}

/**
 * Mutation to mark all notifications as read.
 */
export function useMarkAllAsReadMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      queryClient.setQueriesData<NotificationListResponse>(
        { queryKey: NOTIFICATION_KEYS.lists() },
        (oldData) => {
          if (!oldData) return oldData
          const nowStr = new Date().toISOString()
          return {
            ...oldData,
            data: oldData.data.map((item) => ({ ...item, read_at: nowStr, is_read: true })),
            unread_count: 0,
          }
        }
      )
      queryClient.setQueryData<number>(NOTIFICATION_KEYS.unreadCount(), 0)
      queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all })
    },
  })
}

/**
 * Mutation to delete a notification.
 */
export function useDeleteNotificationMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => notificationService.deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all })
    },
  })
}
