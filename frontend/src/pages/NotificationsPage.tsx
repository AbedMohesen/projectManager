import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bell, CheckCheck } from 'lucide-react'
import { clsx } from 'clsx'
import { AdminNav } from '@/components/layout/AdminNav'
import { NotificationList } from '@/components/notifications/NotificationList'
import {
  useNotifications,
  useUnreadNotificationCount,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
  useDeleteNotificationMutation,
} from '@/hooks/useNotifications'

export default function NotificationsPage() {
  const { t } = useTranslation()
  const [filter, setFilter] = useState<'all' | 'unread'>('all')

  const { data: unreadCount = 0 } = useUnreadNotificationCount()
  const { data: notificationsData, isLoading } = useNotifications({
    status: filter === 'unread' ? 'unread' : undefined,
    per_page: 25,
  })

  const markAsReadMutation = useMarkAsReadMutation()
  const markAllAsReadMutation = useMarkAllAsReadMutation()
  const deleteMutation = useDeleteNotificationMutation()

  const notifications = notificationsData?.data || []

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-start">
      <AdminNav />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Breadcrumb & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
              <Bell className="w-4 h-4" />
              <span>{t('notifications.title', 'الإشعارات')}</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {t('notifications.title', 'الإشعارات')}
            </h1>
            <p className="text-sm text-slate-500">
              {t('notifications.subtitle', 'متابعة التنبيهات الفورية وأنشطة مشروع التخرج')}
            </p>
          </div>

          {/* Mark All As Read Action */}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllAsReadMutation.mutate()}
              disabled={markAllAsReadMutation.isPending}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-50 self-start sm:self-auto"
            >
              <CheckCheck className="w-4 h-4" />
              <span>{t('notifications.mark_all_read', 'تحديد الكل كمقروء')}</span>
            </button>
          )}
        </div>

        {/* Filters Bar & Stats */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={clsx(
                'px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer',
                filter === 'all'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              )}
            >
              {t('notifications.filter_all', 'جميع الإشعارات')}
            </button>

            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={clsx(
                'px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2',
                filter === 'unread'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              )}
            >
              <span>{t('notifications.filter_unread', 'غير المقروءة فقط')}</span>
              {unreadCount > 0 && (
                <span
                  className={clsx(
                    'px-2 py-0.5 rounded-full text-[10px] font-extrabold',
                    filter === 'unread' ? 'bg-white text-blue-700' : 'bg-rose-100 text-rose-700'
                  )}
                >
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          <div className="text-xs text-slate-500 font-medium hidden sm:block">
            {unreadCount > 0
              ? `${unreadCount} ${t('notifications.unread', 'غير مقروءة')}`
              : t('common.status', 'الحالة')}
          </div>
        </div>

        {/* Notifications List Component */}
        <NotificationList
          notifications={notifications}
          isLoading={isLoading}
          onMarkAsRead={(id) => markAsReadMutation.mutate(id)}
          onDelete={(id) => deleteMutation.mutate(id)}
        />
      </main>
    </div>
  )
}
