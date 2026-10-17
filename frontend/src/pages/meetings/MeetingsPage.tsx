import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Calendar,
  CalendarPlus,
  Clock,
  Video,
  FileText,
  ExternalLink,
  Edit3,
  XCircle,
  AlertCircle,
  Users,
  Award,
  MapPin,
  CheckCircle2,
  CalendarDays,
} from 'lucide-react'
import { clsx } from 'clsx'
import { AdminNav } from '@/components/layout/AdminNav'
import {
  useMeetings,
  useUpdateMeetingMutation,
  useCancelMeetingMutation,
} from '@/hooks/useMeetings'
import { useAuthStore } from '@/stores/authStore'
import type { Meeting } from '@/types/meeting'

export default function MeetingsPage() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const roleName = user?.role?.name

  const isSupervisor = roleName === 'supervisor'

  // Tab filter: 'all' | 'upcoming' | 'scheduled' | 'completed' | 'cancelled'
  const [activeTab, setActiveTab] = useState<string>('upcoming')

  // Modals state
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null)
  const [cancellingMeeting, setCancellingMeeting] = useState<Meeting | null>(null)

  // Edit form state
  const [editTitle, setEditTitle] = useState('')
  const [editStartsAt, setEditStartsAt] = useState('')
  const [editEndsAt, setEditEndsAt] = useState('')
  const [editMeetingUrl, setEditMeetingUrl] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  // Fetch meetings
  const { data: meetingsData, isLoading } = useMeetings(
    activeTab === 'all'
      ? undefined
      : activeTab === 'upcoming'
      ? { status: 'upcoming' }
      : { status: activeTab }
  )

  const meetings = useMemo(() => meetingsData?.data ?? [], [meetingsData?.data])

  // Mutations
  const updateMutation = useUpdateMeetingMutation(editingMeeting?.id ?? 0)
  const cancelMutation = useCancelMeetingMutation()

  const openEditModal = (meeting: Meeting) => {
    setEditingMeeting(meeting)
    setEditTitle(meeting.title)
    // Format for datetime-local input: YYYY-MM-DDTHH:mm
    const toLocalIso = (dateStr: string) => {
      const d = new Date(dateStr)
      const offset = d.getTimezoneOffset() * 60000
      return new Date(d.getTime() - offset).toISOString().slice(0, 16)
    }
    setEditStartsAt(toLocalIso(meeting.starts_at))
    setEditEndsAt(toLocalIso(meeting.ends_at))
    setEditMeetingUrl(meeting.meeting_url || '')
    setFormError(null)
  }

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingMeeting) return

    if (!editTitle.trim()) {
      setFormError(t('meetings.titleRequired', 'عنوان الاجتماع مطلوب'))
      return
    }

    const startDate = new Date(editStartsAt)
    const endDate = new Date(editEndsAt)

    if (endDate <= startDate) {
      setFormError(t('meetings.endAfterStart', 'يجب أن يكون وقت انتهاء الاجتماع بعد وقت البدء'))
      return
    }

    try {
      await updateMutation.mutateAsync({
        title: editTitle.trim(),
        starts_at: startDate.toISOString(),
        ends_at: endDate.toISOString(),
        meeting_url: editMeetingUrl.trim() ? editMeetingUrl.trim() : null,
      })
      setEditingMeeting(null)
    } catch (err: any) {
      const msg = err.response?.data?.message || t('meetings.errorUpdating', 'فشل تحديث موعد الاجتماع')
      setFormError(msg)
    }
  }

  const handleCancelSubmit = async () => {
    if (!cancellingMeeting) return
    try {
      await cancelMutation.mutateAsync(cancellingMeeting.id)
      setCancellingMeeting(null)
    } catch (err: any) {
      alert(err.response?.data?.message || t('meetings.errorCancelling', 'فشل إلغاء الاجتماع'))
    }
  }

  // Format date helper (Arabic locale)
  const formatDate = (isoString: string) => {
    const d = new Date(isoString)
    return d.toLocaleDateString('ar-EG', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  // Format time helper
  const formatTime = (isoString: string) => {
    const d = new Date(isoString)
    return d.toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  // Duration in minutes helper
  const getDurationString = (startIso: string, endIso: string) => {
    const start = new Date(startIso).getTime()
    const end = new Date(endIso).getTime()
    const diffMins = Math.round((end - start) / (1000 * 60))
    if (diffMins >= 60) {
      const hours = Math.floor(diffMins / 60)
      const remainingMins = diffMins % 60
      return remainingMins > 0 ? `${hours} ساعة و ${remainingMins} دقيقة` : `${hours} ساعة`
    }
    return `${diffMins} دقيقة`
  }

  // Check if meeting is today
  const isToday = (isoString: string) => {
    const d = new Date(isoString)
    const today = new Date()
    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    )
  }

  const currentTime = useMemo(() => Date.now(), [])

  // Next upcoming meeting for top banner
  const nextMeeting = useMemo(() => {
    const upcomingList = meetings.filter(
      (m) => m.is_scheduled && new Date(m.ends_at).getTime() >= currentTime
    )
    return upcomingList[0] || null
  }, [meetings, currentTime])


  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* Header section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
              <Calendar className="w-4 h-4" />
              <span>{t('meetings.moduleBadge', 'المرحلة 1.2.2 - إدارة اللقاءات الإشرافية')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {t('meetings.pageTitle', 'الاجتماعات الإشرافية')}
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              {t(
                'meetings.pageSubtitle',
                'متابعة وجدولة اللقاءات الدورية مع فرق مشاريع التخرج وتنسيق روابط اللقاءات ومحاور النقاش.'
              )}
            </p>
          </div>

          {/* Action button for supervisor */}
          {isSupervisor && (
            <Link
              to="/supervisor/meetings/create"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm shadow-xs transition-colors shrink-0"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>{t('meetings.scheduleNew', 'جدولة اجتماع جديد')}</span>
            </Link>
          )}
        </div>

        {/* Highlight Banner: Next Upcoming Meeting */}
        {nextMeeting && (
          <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-gradient-to-l from-blue-700 via-blue-800 to-indigo-900 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
            <div className="relative z-10 flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center text-blue-200 shrink-0 border border-white/20">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30">
                    {isToday(nextMeeting.starts_at)
                      ? t('meetings.todayBadge', 'اليوم')
                      : t('meetings.upcomingBadge', 'الاجتماع القادم')}
                  </span>
                  <span className="text-xs text-blue-200">
                    {formatDate(nextMeeting.starts_at)}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mb-1">{nextMeeting.title}</h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-blue-100">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-300" />
                    {formatTime(nextMeeting.starts_at)} - {formatTime(nextMeeting.ends_at)} (
                    {getDurationString(nextMeeting.starts_at, nextMeeting.ends_at)})
                  </span>
                  {nextMeeting.team && (
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-blue-300" />
                      {nextMeeting.team.name || `فريق #${nextMeeting.team.id}`}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {nextMeeting.meeting_url && (
              <a
                href={nextMeeting.meeting_url}
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-10 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-sm shadow-xs transition-colors shrink-0"
              >
                <Video className="w-4 h-4 text-blue-700" />
                <span>{t('meetings.joinNow', 'الانضمام للاجتماع')}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </a>
            )}
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200">
          {[
            { id: 'upcoming', label: t('meetings.tabUpcoming', 'اللقاءات القادمة') },
            { id: 'all', label: t('meetings.tabAll', 'كافة الاجتماعات') },
            { id: 'scheduled', label: t('meetings.tabScheduled', 'المجدولة') },
            { id: 'completed', label: t('meetings.tabCompleted', 'المكتملة') },
            { id: 'cancelled', label: t('meetings.tabCancelled', 'الملغاة') },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'px-4 py-2.5 text-sm font-semibold rounded-t-xl transition-all relative border-b-2 -mb-[2px] whitespace-nowrap',
                activeTab === tab.id
                  ? 'border-blue-700 text-blue-800 bg-blue-50/50'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content list / Cards */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white border border-slate-200 rounded-2xl p-5 animate-pulse space-y-4"
              >
                <div className="h-4 bg-slate-200 rounded-md w-1/3" />
                <div className="h-6 bg-slate-200 rounded-md w-3/4" />
                <div className="h-4 bg-slate-200 rounded-md w-1/2" />
                <div className="h-10 bg-slate-100 rounded-xl w-full" />
              </div>
            ))}
          </div>
        ) : meetings.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-4">
              <CalendarDays className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {t('meetings.emptyTitle', 'لا توجد اجتماعات مسجلة في هذا القسم')}
            </h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              {isSupervisor
                ? t(
                    'meetings.emptySupervisorPrompt',
                    'يمكنك جدولة لقاء جديد مع أي من فرق المشاريع التابعة لك ومشاركة الرابط وموعد اللقاء.'
                  )
                : t(
                    'meetings.emptyStudentPrompt',
                    'سيقوم المشرف الأكاديمي بجدولة اللقاءات وإشعاركم فور تحديد أي موعد جديد.'
                  )}
            </p>
            {isSupervisor && (
              <Link
                to="/supervisor/meetings/create"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-xs transition-colors"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>{t('meetings.scheduleNew', 'جدولة اجتماع جديد')}</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {meetings.map((meeting) => {
              const endsDate = new Date(meeting.ends_at)
              const isPast = endsDate.getTime() < currentTime

              return (
                <div
                  key={meeting.id}
                  className={clsx(
                    'bg-white border rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between',
                    meeting.is_cancelled
                      ? 'border-rose-200 bg-rose-50/20'
                      : isToday(meeting.starts_at)
                      ? 'border-blue-300 ring-1 ring-blue-200'
                      : 'border-slate-200'
                  )}
                >
                  <div>
                    {/* Top Status & Date Header */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={clsx(
                          'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold',
                          meeting.is_cancelled
                            ? 'bg-rose-100 text-rose-700'
                            : meeting.is_completed
                            ? 'bg-slate-100 text-slate-700'
                            : isPast
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        )}
                      >
                        {meeting.is_cancelled ? (
                          <>
                            <XCircle className="w-3.5 h-3.5" />
                            {meeting.status_label || t('meetings.cancelled', 'ملغي')}
                          </>
                        ) : meeting.is_completed ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {meeting.status_label || t('meetings.completed', 'مكتمل')}
                          </>
                        ) : isPast ? (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            {t('meetings.past', 'انتهى')}
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            {meeting.status_label || t('meetings.scheduled', 'مجدول')}
                          </>
                        )}
                      </span>

                      {/* Today Badge */}
                      {isToday(meeting.starts_at) && !meeting.is_cancelled && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[11px] font-bold">
                          {t('meetings.today', 'اليوم')}
                        </span>
                      )}
                    </div>

                    {/* Meeting Title */}
                    <h3 className="text-base font-bold text-slate-900 mb-2 line-clamp-2">
                      {meeting.title}
                    </h3>

                    {/* Team & Supervisor Metadata */}
                    <div className="space-y-1.5 mb-4 text-xs text-slate-600">
                      {meeting.team && (
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-medium text-slate-800">
                            {meeting.team.name || `فريق #${meeting.team.id}`}
                          </span>
                        </div>
                      )}
                      {meeting.supervisor && (
                        <div className="flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            {t('meetings.supervisor', 'المشرف')}: {meeting.supervisor.name}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Date and Time Box */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 mb-4 space-y-1 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                        <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        <span>{formatDate(meeting.starts_at)}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {formatTime(meeting.starts_at)} - {formatTime(meeting.ends_at)}
                        </span>
                        <span className="text-slate-400 mr-1">
                          ({getDurationString(meeting.starts_at, meeting.ends_at)})
                        </span>
                      </div>
                    </div>

                    {/* Meeting URL Button or Notice */}
                    <div className="mb-4">
                      {meeting.meeting_url ? (
                        <a
                          href={meeting.meeting_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 font-semibold text-xs transition-colors border border-blue-200 shadow-2xs"
                        >
                          <Video className="w-4 h-4" />
                          <span>{t('meetings.openMeetingLink', 'فتح رابط الاجتماع')}</span>
                          <ExternalLink className="w-3 h-3 opacity-70" />
                        </a>
                      ) : (
                        <div className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100/70 text-slate-500 text-xs border border-slate-200">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{t('meetings.inPersonNotice', 'لقاء حضوري بالجامعة')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer Actions: Minutes Link + Supervisor Controls (FR-28b) */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <Link
                      to={`/meetings/${meeting.id}/minutes`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 hover:text-blue-800 hover:bg-blue-50 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{t('meetings.minutes', 'محضر الاجتماع')}</span>
                    </Link>

                    {isSupervisor && !meeting.is_cancelled && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openEditModal(meeting)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-blue-700 hover:bg-slate-100 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{t('common.edit', 'تعديل')}</span>
                        </button>
                        <button
                          onClick={() => setCancellingMeeting(meeting)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>{t('meetings.cancelAction', 'إلغاء')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>

      {/* Edit Meeting Modal */}
      {editingMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {t('meetings.editModalTitle', 'تعديل موعد الاجتماع (FR-28ب)')}
              </h2>
              <button
                onClick={() => setEditingMeeting(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('meetings.titleLabel', 'عنوان الاجتماع')}
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('meetings.startsAtLabel', 'وقت البدء')}
                  </label>
                  <input
                    type="datetime-local"
                    value={editStartsAt}
                    onChange={(e) => setEditStartsAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {t('meetings.endsAtLabel', 'وقت الانتهاء')}
                  </label>
                  <input
                    type="datetime-local"
                    value={editEndsAt}
                    onChange={(e) => setEditEndsAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('meetings.urlLabel', 'رابط الاجتماع (اختياري - إدخال يدوي)')}
                </label>
                <input
                  type="url"
                  value={editMeetingUrl}
                  onChange={(e) => setEditMeetingUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  {t(
                    'meetings.urlHelper',
                    'وفقاً للمتطلب FR-28ج، يتم إدخال الرابط يدوياً ولا يتم توليد روابط تلقائية.'
                  )}
                </p>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingMeeting(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors"
                >
                  {t('common.cancel', 'إلغاء')}
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50 transition-colors shadow-xs"
                >
                  {updateMutation.isPending
                    ? t('common.saving', 'جاري الحفظ...')
                    : t('common.saveChanges', 'حفظ التعديلات')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancellingMeeting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
              <XCircle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 mb-2">
              {t('meetings.cancelModalTitle', 'تأكيد إلغاء الاجتماع')}
            </h3>

            <p className="text-sm text-slate-600 mb-4 leading-relaxed">
              {t(
                'meetings.cancelModalPrompt',
                'وفقاً للائحة النظام (FR-28ب)، سيتم تغيير حالة الاجتماع إلى "ملغي" وإرسال إشعار فوري لجميع أعضاء الفريق، مع الاحتفاظ بسجل الاجتماع في المنصة لأغراض التدقيق والمتابعة.'
              )}
            </p>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs mb-5">
              <span className="font-bold text-slate-900 block">{cancellingMeeting.title}</span>
              <span className="text-slate-500">{formatDate(cancellingMeeting.starts_at)}</span>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancellingMeeting(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors"
              >
                {t('common.back', 'تراجع')}
              </button>
              <button
                type="button"
                onClick={handleCancelSubmit}
                disabled={cancelMutation.isPending}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-50 transition-colors shadow-xs"
              >
                {cancelMutation.isPending
                  ? t('common.processing', 'جاري الإلغاء...')
                  : t('meetings.confirmCancel', 'تأكيد الإلغاء')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
