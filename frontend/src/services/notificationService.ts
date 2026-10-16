import { apiClient } from './apiClient'
import type { NotificationItem, NotificationListResponse, UnreadCountResponse } from '@/types/notifications'

export interface GetNotificationsParams {
  status?: 'unread' | 'read'
  unread?: boolean
  page?: number
  per_page?: number
}

export const notificationService = {
  /**
   * Get paginated notifications for the current authenticated user.
   */
  async getNotifications(params?: GetNotificationsParams): Promise<NotificationListResponse> {
    const response = await apiClient.get<NotificationListResponse>('/v1/notifications', {
      params,
    })
    return response.data
  },

  /**
   * Get the unread notifications count.
   */
  async getUnreadCount(): Promise<number> {
    const response = await apiClient.get<UnreadCountResponse>('/v1/notifications/unread-count')
    return response.data.unread_count
  },

  /**
   * Mark a single notification as read.
   */
  async markAsRead(id: string): Promise<NotificationItem> {
    const response = await apiClient.post<{ message: string; data: NotificationItem; unread_count: number }>(
      `/v1/notifications/${id}/read`
    )
    return response.data.data
  },

  /**
   * Mark all unread notifications as read.
   */
  async markAllAsRead(): Promise<number> {
    const response = await apiClient.post<{ message: string; updated_count: number; unread_count: number }>(
      '/v1/notifications/mark-all-read'
    )
    return response.data.updated_count
  },

  /**
   * Delete a notification.
   */
  async deleteNotification(id: string): Promise<void> {
    await apiClient.delete(`/v1/notifications/${id}`)
  },
}
