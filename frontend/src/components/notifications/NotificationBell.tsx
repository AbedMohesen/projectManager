import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Bell,
  CheckCheck,
  Mail,
  Clock,
  Award,
  RefreshCw,
  Users,
  MessageSquare,
  Calendar,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react'
import { clsx } from 'clsx'
import {
  useNotifications,
  useUnreadNotificationCount,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
  useNotificationSubscription,
} from '@/hooks/useNotifications'
import type { NotificationItem } from '@/types/notifications'

function getNotificationIcon(key: string) {
  if (key.includes('invitation')) return Mail
  if (key.includes('deadline')) return Clock
  if (key.includes('evaluation')) return Award
  if (key.includes('revision')) return RefreshCw
  if (key.includes('team')) return Users
  if (key.includes('message')) return MessageSquare
  if (key.includes('meeting')) return Calendar
  return AlertTriangle
}

function formatRelativeTime(dateString: string, isRtl: boolean): string {
  try {
    const diff = Date.now() - new Date(dateString).getTime()
    const minutes = Math.floor(diff / 60000)
    if (minutes < 1) return isRtl ? 'الآن' : 'just now'
    if (minutes < 60) return isRtl ? `منذ ${minutes} دقيقة` : `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return isRtl ? `منذ ${hours} ساعة` : `${hours}h ago`
    const days = Math.floor(hours / 24)
    return isRtl ? `منذ ${days} يوم` : `${days}d ago`
  } catch {
    return dateString
  }
}

export function NotificationBell() {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir() === 'rtl'
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [toastNotification, setToastNotification] = useState<NotificationItem | null>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const { data: unreadCount = 0 } = useUnreadNotificationCount()
  const { data: notificationsData, isLoading } = useNotifications({ per_page: 5 })
  const markAsReadMutation = useMarkAsReadMutation()
  const markAllAsReadMutation = useMarkAllAsReadMutation()

  // Real-time WebSocket subscription via Laravel Echo (FR-32a)
  useNotificationSubscription((newNotification) => {
    setToastNotification(newNotification)
    const timer = setTimeout(() => {
      setToastNotification(null)
    }, 5000)
    return () => clearTimeout(timer)
  })

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleNotificationClick = (notification: NotificationItem) => {
    if (!notification.is_read) {
      markAsReadMutation.mutate(notification.id)
    }
    setIsOpen(false)

    // Contextual routing based on notification type
    if (notification.translation_key.includes('invitation')) {
      navigate('/invitations')
    } else if (notification.translation_key.includes('team')) {
      navigate('/team')
    } else if (notification.translation_key.includes('evaluation')) {
      navigate('/team')
    } else {
      navigate('/notifications')
    }
  }

  const notifications = notificationsData?.data || []

  return (
    <div className="relative inline-block text-start" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          'relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer',
          isOpen && 'bg-blue-50 text-blue-700'
        )}
        title={t('notifications.bell', 'الإشعارات')}
        aria-label={t('notifications.bell', 'الإشعارات')}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 end-1.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-xs animate-pulse">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Floating Real-Time Toast Preview */}
      {toastNotification && !isOpen && (
        <div className="fixed top-18 end-6 z-50 max-w-sm w-full bg-white border border-blue-200 shadow-xl rounded-2xl p-4 transition-all duration-300 animate-slide-in">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-blue-900 mb-0.5">
                {t('notifications.live_toast', 'إشعار جديد')}
              </p>
              <p className="text-sm text-slate-700 font-medium line-clamp-2">
                {String(t(toastNotification.translation_key, toastNotification.variables))}
              </p>
            </div>
            <button
              onClick={() => setToastNotification(null)}
              className="text-slate-400 hover:text-slate-600 p-1 text-xs"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          className={clsx(
            'absolute end-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden text-slate-900',
            'animate-in fade-in zoom-in-95 duration-150'
          )}
        >
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900">
                {t('notifications.title', 'الإشعارات')}
              </h3>
              {unreadCount > 0 && (
                <span className="bg-blue-100 text-blue-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} {t('notifications.unread', 'غير مقروءة')}
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllAsReadMutation.mutate()}
                disabled={markAllAsReadMutation.isPending}
                className="text-xs text-blue-700 hover:text-blue-900 font-medium flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t('notifications.mark_all_read', 'تحديد الكل كمقروء')}</span>
              </button>
            )}
          </div>

          {/* List items */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {isLoading ? (
              <div className="p-8 text-center text-slate-400">
                <div className="w-6 h-6 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                <p className="text-xs">{t('common.loading', 'جاري التحميل...')}</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center text-slate-500">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2 text-slate-400">
                  <Bell className="w-5 h-5 opacity-40" />
                </div>
                <p className="text-xs font-semibold text-slate-700">{t('notifications.empty_title', 'لا توجد إشعارات حالياً')}</p>
              </div>
            ) : (
              notifications.map((item) => {
                const Icon = getNotificationIcon(item.translation_key)
                const isUnread = !item.is_read

                return (
                  <div
                    key={item.id}
                    onClick={() => handleNotificationClick(item)}
                    className={clsx(
                      'p-3.5 flex items-start gap-3 hover:bg-slate-50 cursor-pointer transition-colors relative',
                      isUnread && 'bg-blue-50/40'
                    )}
                  >
                    <div
                      className={clsx(
                        'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5',
                        isUnread ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                      )}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p
                        className={clsx(
                          'text-xs leading-relaxed',
                          isUnread ? 'font-semibold text-slate-900' : 'text-slate-600'
                        )}
                      >
                        {String(t(item.translation_key, item.variables))}
                      </p>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {formatRelativeTime(item.created_at, isRtl)}
                      </span>
                    </div>

                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-2" />
                    )}
                  </div>
                )
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-2 border-t border-slate-100 bg-slate-50/50 text-center">
            <Link
              to="/notifications"
              onClick={() => setIsOpen(false)}
              className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-bold text-blue-700 hover:text-blue-900 rounded-lg hover:bg-white transition-colors"
            >
              <span>{t('notifications.view_all', 'عرض جميع الإشعارات')}</span>
              {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
