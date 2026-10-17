import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Archive,
  Award,
  GraduationCap,
  MessageSquare,
  ShieldAlert,
  Users,
  AlertCircle,
} from 'lucide-react'
import { clsx } from 'clsx'
import { AdminNav } from '@/components/layout/AdminNav'
import { ChatMessageList } from '@/components/chat/ChatMessageList'
import { ChatComposer } from '@/components/chat/ChatComposer'
import {
  useConversations,
  useMessages,
  useSendMessage,
  useArchiveConversation,
  useConversationSubscription,
} from '@/hooks/useConversation'
import { useAuthStore } from '@/stores/authStore'

export default function TeamConversationPage() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const roleName = user?.role?.name

  const isSupervisor = roleName === 'supervisor'
  const isCoordinator = roleName === 'coordinator'
  const isAdmin = roleName === 'admin'

  // Selected conversation ID (for supervisor switching between supervised teams)
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null)
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)

  // 1. Fetch user's accessible conversations
  const {
    data: conversationsData,
    isLoading: isLoadingConversations,
  } = useConversations()

  const conversations = conversationsData?.data ?? []

  // Derive active conversation: selected or first available
  const effectiveConversationId =
    selectedConversationId ?? (conversations.length > 0 ? conversations[0].id : null)

  const activeConversation = conversations.find((c) => c.id === effectiveConversationId)
  const conversationId = activeConversation?.id

  const { data: messagesData, isLoading: isLoadingMessages } = useMessages(conversationId)
  const messages = messagesData?.data ?? []

  // 3. Real-time Echo WebSocket listener
  useConversationSubscription(conversationId)

  // 4. Mutations
  const sendMessageMutation = useSendMessage(conversationId)
  const archiveMutation = useArchiveConversation()

  const handleSendMessage = async (body: string) => {
    setErrorBanner(null)
    try {
      await sendMessageMutation.mutateAsync({ body })
    } catch (err: any) {
      const msg = err.response?.data?.message || t('chat.errorSending', 'فشل إرسال الرسالة. الرجاء المحاولة مرة أخرى.')
      setErrorBanner(msg)
    }
  }

  const handleArchive = async () => {
    if (!conversationId) return
    setErrorBanner(null)
    try {
      await archiveMutation.mutateAsync(conversationId)
      setShowArchiveConfirm(false)
    } catch (err: any) {
      const msg = err.response?.data?.message || t('chat.errorArchiving', 'فشل أرشفة المحادثة.')
      setErrorBanner(msg)
    }
  }

  // Guard: Coordinator or Admin (FR-27a, US-100)
  if (isCoordinator || isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <AdminNav />
        <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-8 flex items-center justify-center">
          <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center max-w-lg shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-700 mx-auto flex items-center justify-center mb-4">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              {t('chat.restrictedTitle', 'خصوصية المحادثات الأكاديمية (FR-27أ)')}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {t(
                'chat.restrictedNotice',
                'وفقاً للائحة مشاريع التخرج، فإن محادثات الفرق خاصة ومقتصرة على أعضاء الفريق والمشرف الأكاديمي فقط. لا يملك منسق القسم أو مدير النظام صلاحية الإطلاع على محتوى المراسلات، وتقتصر صلاحيتهما على المؤشرات الإحصائية العامة.'
              )}
            </p>
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-blue-800 text-white text-sm font-semibold hover:bg-blue-900 transition-colors shadow-xs"
            >
              {t('common.backToDashboard', 'العودة للوحة التحكم')}
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100/70 flex flex-col">
      <AdminNav />

      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6 flex flex-col">
        {/* Page Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {t('chat.pageTitle', 'محادثة الفريق الرسمية')}
              </h1>
              {activeConversation?.is_archived ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                  <Archive className="w-3 h-3" />
                  {t('chat.badgeArchived', 'مؤرشفة')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 border border-green-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse" />
                  {t('chat.badgeActive', 'نشطة')}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {t('chat.pageSubtitle', 'قناة تواصل فورية موثقة بين طلاب المشروع والمشرف الأكاديمي المباشر')}
            </p>
          </div>

          {/* Supervisor Actions (Archive Button) */}
          {isSupervisor && activeConversation && !activeConversation.is_archived && (
            <button
              type="button"
              onClick={() => setShowArchiveConfirm(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-white text-amber-800 border border-amber-300 hover:bg-amber-50 transition-colors shadow-xs"
            >
              <Archive className="w-4 h-4 text-amber-700" />
              <span>{t('chat.archiveButton', 'أرشفة المحادثة (إغلاق المشروع)')}</span>
            </button>
          )}
        </div>

        {/* Error Banner */}
        {errorBanner && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorBanner}</span>
            </div>
            <button
              onClick={() => setErrorBanner(null)}
              className="text-xs text-red-600 hover:underline font-semibold"
            >
              {t('common.dismiss', 'إغلاق')}
            </button>
          </div>
        )}

        {/* Main Content Card: Sidebar (Teams) + Chat Area */}
        <div className="flex-1 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col md:flex-row min-h-[550px] sm:min-h-[640px]">
          {/* Supervisor Multiple Teams Sidebar */}
          {isSupervisor && (
            <aside className="w-full md:w-72 lg:w-80 border-b md:border-b-0 md:border-e border-slate-200 bg-slate-50/50 flex flex-col">
              <div className="p-3.5 border-b border-slate-200 bg-white">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-blue-700" />
                  {t('chat.supervisedTeams', 'فرق المشاريع المُشرف عليها')}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-2 space-y-1">
                {isLoadingConversations ? (
                  <div className="p-4 space-y-2">
                    <div className="w-full h-12 bg-slate-200 rounded-xl animate-pulse" />
                    <div className="w-full h-12 bg-slate-200 rounded-xl animate-pulse" />
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    {t('chat.noSupervisedTeams', 'لا توجد فرق مشروعات مرتبطة بك حالياً.')}
                  </div>
                ) : (
                  conversations.map((conv) => {
                    const isSelected = conv.id === selectedConversationId
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => setSelectedConversationId(conv.id)}
                        className={clsx(
                          'w-full text-start p-3 rounded-xl transition-all flex flex-col gap-1',
                          isSelected
                            ? 'bg-blue-800 text-white shadow-xs'
                            : 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-200/80'
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sm truncate">
                            {conv.team?.name || `${t('chat.teamLabel', 'فريق')} #${conv.team_id}`}
                          </span>
                          {conv.is_archived && (
                            <span
                              className={clsx(
                                'text-[10px] px-1.5 py-0.2 rounded-sm font-semibold',
                                isSelected ? 'bg-blue-900 text-blue-200' : 'bg-slate-100 text-slate-500'
                              )}
                            >
                              {t('chat.archivedShort', 'مؤرشف')}
                            </span>
                          )}
                        </div>
                        <div
                          className={clsx(
                            'text-xs truncate flex items-center gap-1',
                            isSelected ? 'text-blue-100' : 'text-slate-500'
                          )}
                        >
                          <Users className="w-3 h-3 shrink-0" />
                          <span>
                            {conv.team?.members_count ?? 0} {t('chat.membersCount', 'أعضاء')}
                          </span>
                        </div>
                        {conv.latest_message && (
                          <p
                            className={clsx(
                              'text-[11px] truncate mt-0.5',
                              isSelected ? 'text-blue-200' : 'text-slate-400'
                            )}
                          >
                            <span className="font-medium">{conv.latest_message.sender_name}: </span>
                            {conv.latest_message.body}
                          </p>
                        )}
                      </button>
                    )
                  })
                )}
              </div>
            </aside>
          )}

          {/* Student No-Team Guard */}
          {!isSupervisor && !isLoadingConversations && conversations.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
              <div className="w-16 h-16 rounded-2xl bg-slate-200 text-slate-600 flex items-center justify-center mb-4">
                <GraduationCap className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                {t('chat.noTeamTitle', 'أنت غير مسجل في أي فريق عمل حالياً')}
              </h3>
              <p className="text-sm text-slate-500 max-w-md leading-relaxed mb-6">
                {t(
                  'chat.noTeamDescription',
                  'للوصول إلى قناة المحادثة الرسمية، يجب أن تكون عضواً نشطاً في فريق مشروع تخرج معتمد.'
                )}
              </p>
              <Link
                to="/team"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-800 text-white text-sm font-semibold hover:bg-blue-900 transition-colors shadow-xs"
              >
                <Users className="w-4 h-4" />
                <span>{t('chat.goToTeams', 'الانتقال لصفحة تشكيل الفريق')}</span>
              </Link>
            </div>
          ) : (
            /* Active Chat Window */
            <section className="flex-1 flex flex-col min-h-0 bg-white">
              {/* Active Channel Header */}
              <div className="px-4 py-3 sm:px-6 sm:py-3.5 border-b border-slate-200 bg-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900 text-base leading-tight">
                      {activeConversation?.team?.name ||
                        `${t('chat.teamLabel', 'فريق')} #${activeConversation?.team_id ?? ''}`}
                    </h2>
                    <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                      {activeConversation?.team?.supervisor && (
                        <span className="flex items-center gap-1 font-medium text-teal-700">
                          <Award className="w-3.5 h-3.5" />
                          <span>{activeConversation.team.supervisor.name}</span>
                        </span>
                      )}
                      <span>•</span>
                      <span>
                        {activeConversation?.team?.members_count ?? 0} {t('chat.membersCount', 'أعضاء')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to="/team"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                  >
                    <Users className="w-3.5 h-3.5 text-slate-500" />
                    <span>{t('chat.teamDetails', 'بيانات الفريق')}</span>
                  </Link>
                </div>
              </div>

              {/* Messages Scroll Area */}
              <ChatMessageList
                messages={messages}
                isLoading={isLoadingMessages}
                isArchived={activeConversation?.is_archived}
              />

              {/* Message Composer Area */}
              <ChatComposer
                onSendMessage={handleSendMessage}
                isSending={sendMessageMutation.isPending}
                isArchived={activeConversation?.is_archived}
              />
            </section>
          )}
        </div>
      </main>

      {/* Archive Confirmation Modal (Supervisor only, FR-27b, US-086) */}
      {showArchiveConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4">
              <Archive className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              {t('chat.confirmArchiveTitle', 'تأكيد أرشفة محادثة الفريق')}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {t(
                'chat.confirmArchiveDesc',
                'هل أنت متأكد من أرشفة محادثة هذا الفريق؟ سيتم قفل القناة لتصبح للقراءة فقط، ولن يتمكن أي عضو من إرسال رسائل جديدة بعد ذلك.'
              )}
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowArchiveConfirm(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
              >
                {t('common.cancel', 'إلغاء')}
              </button>
              <button
                type="button"
                onClick={handleArchive}
                disabled={archiveMutation.isPending}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-amber-700 text-white hover:bg-amber-800 transition-colors shadow-xs"
              >
                {archiveMutation.isPending ? (
                  <span>{t('common.processing', 'جاري المعالجة...')}</span>
                ) : (
                  <>
                    <Archive className="w-4 h-4" />
                    <span>{t('chat.confirmArchiveBtn', 'تأكيد الأرشفة')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
