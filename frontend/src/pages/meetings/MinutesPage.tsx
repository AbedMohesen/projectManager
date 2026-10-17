import React, { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  FileText,
  Clock,
  Calendar,
  Users,
  Award,
  Edit3,
  ShieldCheck,
  MessageSquare,
  AlertCircle,
  PlusCircle,
  User,
} from 'lucide-react'
import { clsx } from 'clsx'
import { AdminNav } from '@/components/layout/AdminNav'
import { useMeeting } from '@/hooks/useMeetings'
import {
  useMeetingMinutesByMeeting,
  useAddSupervisorNoteMutation,
} from '@/hooks/useMeetingMinutes'
import { useAuthStore } from '@/stores/authStore'

export default function MinutesPage() {
  const { t } = useTranslation()
  const { meetingId } = useParams<{ meetingId: string }>()
  const user = useAuthStore((s) => s.user)

  const numMeetingId = Number(meetingId)

  const { data: meetingData, isLoading: isLoadingMeeting } = useMeeting(numMeetingId)
  const meeting = meetingData?.data

  const {
    data: minutesData,
    isLoading: isLoadingMinutes,
  } = useMeetingMinutesByMeeting(numMeetingId)
  const minutes = minutesData?.data

  // Supervisor note state
  const [showNoteModal, setShowNoteModal] = useState(false)
  const [noteContent, setNoteContent] = useState('')
  const [noteError, setNoteError] = useState<string | null>(null)

  const addNoteMutation = useAddSupervisorNoteMutation(minutes?.id ?? 0, numMeetingId)

  // Roles & permissions
  const isAuthor = minutes ? user?.id === minutes.author_id : false
  const isLeader = meeting?.team ? user?.id === meeting.team.leader_id : false
  const isSupervisor =
    meeting && user?.supervisor_profile_id
      ? Number(meeting.supervisor_id) === Number(user.supervisor_profile_id)
      : false

  const handleOpenNoteModal = () => {
    setNoteContent(minutes?.supervisor_note || '')
    setNoteError(null)
    setShowNoteModal(true)
  }

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!minutes) return

    if (!noteContent.trim()) {
      setNoteError(t('minutes.noteRequired', 'يرجى إدخال نص الملاحظة'))
      return
    }

    try {
      await addNoteMutation.mutateAsync({ supervisor_note: noteContent.trim() })
      setShowNoteModal(false)
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        t('minutes.errorSavingNote', 'فشل حفظ ملاحظة المشرف')
      setNoteError(msg)
    }
  }

  const formatDate = (isoString?: string) => {
    if (!isoString) return ''
    return new Date(isoString).toLocaleDateString('ar-EG', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const formatTime = (isoString?: string) => {
    if (!isoString) return ''
    return new Date(isoString).toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  if (isLoadingMeeting || isLoadingMinutes) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <AdminNav />
        <main className="flex-1 max-w-4xl w-full mx-auto p-8">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse space-y-4">
            <div className="h-6 bg-slate-200 rounded-md w-1/3" />
            <div className="h-4 bg-slate-200 rounded-md w-1/2" />
            <div className="h-32 bg-slate-100 rounded-xl w-full" />
          </div>
        </main>
      </div>
    )
  }

  if (!meeting) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <AdminNav />
        <main className="flex-1 max-w-4xl w-full mx-auto p-8 flex items-center justify-center">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md shadow-sm">
            <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              {t('minutes.meetingNotFound', 'الاجتماع غير موجود')}
            </h2>
            <Link
              to="/team/meetings"
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors"
            >
              {t('meetings.backToMeetings', 'العودة لقائمة الاجتماعات')}
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* Breadcrumb navigation */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-4 font-medium">
          <Link to="/dashboard" className="hover:text-blue-700 transition-colors">
            {t('nav.dashboard', 'لوحة التحكم')}
          </Link>
          <span>/</span>
          <Link to="/team/meetings" className="hover:text-blue-700 transition-colors">
            {t('meetings.pageTitle', 'الاجتماعات الإشرافية')}
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-semibold">
            {t('minutes.title', 'محضر الاجتماع')}
          </span>
        </div>

        {/* Meeting summary header card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
                <FileText className="w-4 h-4" />
                <span>{t('minutes.moduleBadge', 'المرحلة 1.2.3 - توثيق محاضر الاجتماعات')}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {meeting.title}
              </h1>
            </div>

            {/* Action button if leader and minutes not created yet */}
            {!minutes && isLeader && (
              <Link
                to={`/meetings/${meeting.id}/minutes/edit`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm shadow-xs transition-colors shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t('minutes.writeNow', 'كتابة محضر الاجتماع (FR-29)')}</span>
              </Link>
            )}

            {/* Action button if author to edit minutes */}
            {minutes && isAuthor && (
              <Link
                to={`/meetings/${meeting.id}/minutes/edit`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors shrink-0"
              >
                <Edit3 className="w-4 h-4 text-blue-700" />
                <span>{t('minutes.editAction', 'تعديل المحضر (FR-29ب)')}</span>
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{formatDate(meeting.starts_at)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                {formatTime(meeting.starts_at)} - {formatTime(meeting.ends_at)}
              </span>
            </div>
            {meeting.team && (
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-400 shrink-0" />
                <span>{meeting.team.name || `فريق #${meeting.team.id}`}</span>
              </div>
            )}
          </div>
        </div>

        {/* Minutes Content Section */}
        {minutes ? (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
              {/* Author & Timestamp meta */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-100 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block text-sm">
                      {minutes.author?.name || t('minutes.authorLeader', 'قائد الفريق كاتب المحضر')}
                    </span>
                    <span className="text-slate-500">
                      {t('minutes.publishedAt', 'تاريخ التدوين:')} {formatDate(minutes.created_at)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('minutes.auditLogged', 'موثق بسجل التدقيق (FR-29ب)')}</span>
                  </span>
                </div>
              </div>

              {/* Text content (FR-29c: text-only) */}
              <div className="prose max-w-none text-slate-800 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                {minutes.content}
              </div>

              {minutes.updated_at !== minutes.created_at && (
                <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-400">
                  {t('minutes.lastEditedAt', 'آخر تعديل محفوظ:')} {formatDate(minutes.updated_at)} - {formatTime(minutes.updated_at)}
                </div>
              )}
            </div>

            {/* Supervisor Academic Note (FR-29a, US-036) */}
            <div
              className={clsx(
                'rounded-2xl p-6 border transition-all',
                minutes.supervisor_note
                  ? 'bg-amber-50/60 border-amber-200/80 shadow-xs'
                  : 'bg-white border-dashed border-slate-300'
              )}
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {t('minutes.supervisorNoteTitle', 'ملاحظة وتوجيه المشرف الأكاديمي (FR-29أ)')}
                    </h3>
                    <span className="text-xs text-slate-500">
                      {meeting.supervisor?.name || t('meetings.supervisor', 'المشرف')}
                    </span>
                  </div>
                </div>

                {isSupervisor && (
                  <button
                    onClick={handleOpenNoteModal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900 hover:bg-amber-50 text-xs font-semibold shadow-2xs transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>
                      {minutes.supervisor_note
                        ? t('minutes.editNoteAction', 'تعديل الملاحظة')
                        : t('minutes.addNoteAction', 'إضافة ملاحظة توجيهية')}
                    </span>
                  </button>
                )}
              </div>

              {minutes.supervisor_note ? (
                <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap mt-2 pr-10">
                  {minutes.supervisor_note}
                </div>
              ) : (
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {t(
                    'minutes.noSupervisorNoteYet',
                    'لم يضف المشرف الأكاديمي أي ملاحظات تعقيبية على هذا المحضر بعد.'
                  )}
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Empty state when minutes not yet created */
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-xs">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-4">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              {t('minutes.emptyTitle', 'لم يتم تدوين محضر هذا الاجتماع بعد')}
            </h3>
            <p className="text-sm text-slate-500 mb-6 leading-relaxed">
              {isLeader
                ? t(
                    'minutes.leaderEmptyPrompt',
                    'بصفتك قائداً للفريق (FR-29)، يمكنك تدوين ما تم الاتفاق عليه خلال هذا اللقاء ومشاركته مع أعضاء الفريق والمشرف الأكاديمي.'
                  )
                : t(
                    'minutes.memberEmptyPrompt',
                    'وفقاً للائحة النظام (FR-29)، قائد الفريق هو المخول بكتابة محضر الاجتماع فور انتهاء اللقاء وتوثيق الاتفاقيات.'
                  )}
            </p>
            {isLeader && (
              <Link
                to={`/meetings/${meeting.id}/minutes/edit`}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold shadow-xs transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t('minutes.writeNow', 'كتابة محضر الاجتماع')}</span>
              </Link>
            )}
          </div>
        )}
      </main>

      {/* Supervisor Note Modal (FR-29a) */}
      {showNoteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-600" />
                <span>{t('minutes.supervisorNoteTitle', 'ملاحظة المشرف الأكاديمي (FR-29أ)')}</span>
              </h2>
              <button
                onClick={() => setShowNoteModal(false)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {noteError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{noteError}</span>
              </div>
            )}

            <form onSubmit={handleSaveNote} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t('minutes.noteTextLabel', 'نص التعليق أو الملاحظة الأكاديمية')}
                </label>
                <textarea
                  rows={4}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  placeholder="أدخل توجيهاتك أو ملاحظاتك على محضر الاجتماع..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent placeholder:text-slate-400"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowNoteModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors"
                >
                  {t('common.cancel', 'إلغاء')}
                </button>
                <button
                  type="submit"
                  disabled={addNoteMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 transition-colors shadow-xs"
                >
                  {addNoteMutation.isPending
                    ? t('common.saving', 'جاري الحفظ...')
                    : t('minutes.saveNoteBtn', 'حفظ الملاحظة')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
