import { useTranslation } from 'react-i18next'
import {
  Mail,
  Clock,
  Award,
  RefreshCw,
  Users,
  MessageSquare,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  BellOff,
} from 'lucide-react'
import { clsx } from 'clsx'
import type { NotificationItem } from '@/types/notifications'

interface NotificationListProps {
  notifications: NotificationItem[]
  isLoading?: boolean
  onMarkAsRead: (id: string) => void
  onDelete: (id: string) => void
}

function getNotificationVisuals(key: string) {
  if (key.includes('invitation')) {
    return { icon: Mail, bg: 'bg-blue-50 text-blue-700 border-blue-200' }
  }
  if (key.includes('deadline')) {
    return { icon: Clock, bg: 'bg-amber-50 text-amber-700 border-amber-200' }
  }
  if (key.includes('evaluation')) {
    return { icon: Award, bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
  }
  if (key.includes('revision')) {
    return { icon: RefreshCw, bg: 'bg-purple-50 text-purple-700 border-purple-200' }
  }
  if (key.includes('team')) {
    return { icon: Users, bg: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
  }
  if (key.includes('message')) {
    return { icon: MessageSquare, bg: 'bg-sky-50 text-sky-700 border-sky-200' }
  }
  if (key.includes('meeting')) {
    return { icon: Calendar, bg: 'bg-teal-50 text-teal-700 border-teal-200' }
  }
  return { icon: AlertTriangle, bg: 'bg-slate-50 text-slate-700 border-slate-200' }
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

export function NotificationList({
  notifications,
  isLoading,
  onMarkAsRead,
  onDelete,
}: NotificationListProps) {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir() === 'rtl'

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="p-5 bg-white rounded-2xl border border-slate-200 animate-pulse flex items-start gap-4"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-100 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-slate-100 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-1/4" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (notifications.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
        <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
          <BellOff className="w-8 h-8" />
        </div>
        <h3 className="text-base font-bold text-slate-900 mb-1">
          {t('notifications.empty_title', 'لا توجد إشعارات حالياً')}
        </h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          {t(
            'notifications.empty_desc',
            'ستظهر هنا التنبيهات الجديدة المتعلقة بفريقك ومواعيد التسليم والتقييمات فور ورودها.'
          )}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {notifications.map((item) => {
        const { icon: Icon, bg } = getNotificationVisuals(item.translation_key)
        const isUnread = !item.is_read

        return (
          <div
            key={item.id}
            className={clsx(
              'group bg-white rounded-2xl border p-5 transition-all duration-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4',
              isUnread
                ? 'border-blue-300/80 bg-blue-50/20 shadow-blue-500/5'
                : 'border-slate-200 hover:border-slate-300'
            )}
          >
            <div className="flex items-start gap-4 flex-1">
              {/* Type Icon */}
              <div
                className={clsx(
                  'w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border',
                  bg
                )}
              >
                <Icon className="w-5 h-5" />
              </div>

              {/* Text & Meta */}
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p
                    className={clsx(
                      'text-sm leading-relaxed',
                      isUnread ? 'font-bold text-slate-900' : 'text-slate-700'
                    )}
                  >
                    {String(t(item.translation_key, item.variables))}
                  </p>
                  {isUnread && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700 shrink-0">
                      {t('notifications.new_badge', 'جديد')}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400">
                  {formatRelativeTime(item.created_at, isRtl)}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 self-end sm:self-center shrink-0 opacity-90 sm:opacity-100">
              {isUnread && (
                <button
                  type="button"
                  onClick={() => onMarkAsRead(item.id)}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                  title={t('notifications.mark_read', 'تحديد كمقروء')}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t('notifications.mark_read', 'تحديد كمقروء')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title={t('notifications.delete', 'حذف')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
