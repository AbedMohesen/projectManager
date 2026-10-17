import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Award, Crown, MessageSquare, ShieldCheck, User as UserIcon } from 'lucide-react'
import { clsx } from 'clsx'
import type { Message } from '@/types/conversation'
import { useAuthStore } from '@/stores/authStore'

interface ChatMessageListProps {
  messages: Message[]
  isLoading?: boolean
  isArchived?: boolean
}

export function ChatMessageList({ messages, isLoading, isArchived }: ChatMessageListProps) {
  const { t, i18n } = useTranslation()
  const currentUser = useAuthStore((s) => s.user)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Format message timestamp in localized Arabic / English format
  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString)
      return new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-EG' : 'en-US', {
        hour: 'numeric',
        minute: 'numeric',
        hour12: true,
      }).format(date)
    } catch {
      return ''
    }
  }

  const formatDateLabel = (isoString: string) => {
    try {
      const date = new Date(isoString)
      return new Intl.DateTimeFormat(i18n.language === 'ar' ? 'ar-EG' : 'en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }).format(date)
    } catch {
      return ''
    }
  }

  if (isLoading) {
    return (
      <div className="flex-1 p-6 space-y-4 overflow-y-auto bg-slate-50">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />
          <div className="space-y-2">
            <div className="w-32 h-4 bg-slate-200 rounded-sm animate-pulse" />
            <div className="w-64 h-16 bg-slate-200 rounded-2xl animate-pulse" />
          </div>
        </div>
        <div className="flex items-start gap-3 justify-end">
          <div className="space-y-2 flex flex-col items-end">
            <div className="w-24 h-4 bg-slate-200 rounded-sm animate-pulse" />
            <div className="w-48 h-12 bg-slate-200 rounded-2xl animate-pulse" />
          </div>
          <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />
        </div>
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse" />
          <div className="space-y-2">
            <div className="w-28 h-4 bg-slate-200 rounded-sm animate-pulse" />
            <div className="w-80 h-20 bg-slate-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-50 text-center">
        <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 text-blue-800 flex items-center justify-center mb-4 shadow-xs">
          <MessageSquare className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-1">
          {t('chat.emptyTitle', 'قناة المحادثة الرسمية للفريق')}
        </h3>
        <p className="text-sm text-slate-500 max-w-md leading-relaxed">
          {t(
            'chat.emptyDescription',
            'هذه القناة خاصة ومخصصة حصراً لأعضاء الفريق والمشرف الأكاديمي. ابدأ بنشر أول رسالة لتنسيق المهام ومتابعة مستجدات المشروع.'
          )}
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/60">
      {/* Privacy Notice Reminder (FR-27a) */}
      <div className="mx-auto max-w-md text-center py-2 px-3 rounded-xl bg-blue-50/70 border border-blue-200/60 text-xs text-blue-800 flex items-center justify-center gap-2">
        <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
        <span>{t('chat.privacyNotice', 'محادثة خاصة: تقتصر الرؤية على أعضاء الفريق والمشرف وفقاً للمعيار الأكاديمي.')}</span>
      </div>

      {isArchived && (
        <div className="mx-auto max-w-md text-center py-2.5 px-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
          {t('chat.archivedNotice', 'هذه المحادثة مؤرشفة نظراً لإغلاق المشروع. المحادثة للقراءة فقط.')}
        </div>
      )}

      {/* Messages */}
      {messages.map((msg, index) => {
        const isMe = msg.sender_id === currentUser?.id
        const isSupervisor = msg.sender_role === 'supervisor'
        const isTeamLeader = msg.sender_role === 'team_leader'

        // Show date header if first or date changed
        const prevMsg = messages[index - 1]
        const showDate =
          !prevMsg ||
          new Date(prevMsg.created_at).toDateString() !== new Date(msg.created_at).toDateString()

        return (
          <div key={msg.id} className="space-y-2">
            {showDate && (
              <div className="flex items-center justify-center my-4">
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-200/80 text-slate-600 shadow-2xs">
                  {formatDateLabel(msg.created_at)}
                </span>
              </div>
            )}

            <div
              className={clsx('flex items-end gap-2.5 sm:gap-3', isMe ? 'flex-row-reverse' : 'flex-row')}
            >
              {/* Avatar */}
              <div
                className={clsx(
                  'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs',
                  isMe
                    ? 'bg-blue-800 text-white'
                    : isSupervisor
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-200 text-slate-700'
                )}
                title={msg.sender_name ?? ''}
              >
                {isSupervisor ? (
                  <Award className="w-4 h-4" />
                ) : isTeamLeader ? (
                  <Crown className="w-4 h-4" />
                ) : (
                  <UserIcon className="w-4 h-4" />
                )}
              </div>

              {/* Message Bubble Container */}
              <div className={clsx('flex flex-col max-w-[82%] sm:max-w-[70%]', isMe ? 'items-end' : 'items-start')}>
                {/* Sender Metadata (name & role) */}
                {!isMe && (
                  <div className="flex items-center gap-2 mb-1 px-1">
                    <span className="text-xs font-semibold text-slate-800">
                      {msg.sender_name ?? t('chat.unknownSender', 'مشارك')}
                    </span>
                    {isSupervisor && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                        <Award className="w-3 h-3" />
                        {t('chat.roleSupervisor', 'المشرف')}
                      </span>
                    )}
                    {isTeamLeader && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <Crown className="w-3 h-3" />
                        {t('chat.roleLeader', 'القائد')}
                      </span>
                    )}
                  </div>
                )}

                {/* Bubble */}
                <div
                  className={clsx(
                    'px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-xs transition-shadow',
                    isMe
                      ? 'bg-blue-800 text-white rounded-2xl rounded-br-xs'
                      : isSupervisor
                      ? 'bg-teal-50/50 text-slate-900 border border-teal-200 rounded-2xl rounded-bl-xs'
                      : 'bg-white text-slate-900 border border-slate-200 rounded-2xl rounded-bl-xs'
                  )}
                >
                  <p>{msg.body}</p>
                  <div
                    className={clsx(
                      'text-[10px] mt-1 flex items-center justify-end gap-1',
                      isMe ? 'text-blue-200' : 'text-slate-400'
                    )}
                  >
                    <span>{formatTime(msg.created_at)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      })}

      <div ref={bottomRef} />
    </div>
  )
}
