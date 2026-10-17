import React, { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Save,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Info,
} from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { useMeeting } from '@/hooks/useMeetings'
import {
  useMeetingMinutesByMeeting,
  useCreateMinutesMutation,
  useUpdateMinutesMutation,
} from '@/hooks/useMeetingMinutes'
import { useAuthStore } from '@/stores/authStore'

export default function MinutesEditorPage() {
  const { t } = useTranslation()
  const { meetingId } = useParams<{ meetingId: string }>()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)

  const numMeetingId = Number(meetingId)

  const { data: meetingData, isLoading: isLoadingMeeting } = useMeeting(numMeetingId)
  const meeting = meetingData?.data

  const {
    data: minutesData,
    isLoading: isLoadingMinutes,
  } = useMeetingMinutesByMeeting(numMeetingId)
  const existingMinutes = minutesData?.data

  const isEditing = Boolean(existingMinutes)

  // State
  const [editedContent, setEditedContent] = useState<string | null>(null)
  const content = editedContent !== null ? editedContent : (existingMinutes?.content ?? '')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const createMutation = useCreateMinutesMutation(numMeetingId)
  const updateMutation = useUpdateMinutesMutation(existingMinutes?.id ?? 0, numMeetingId)

  // Permissions check
  const isLeader = meeting?.team ? user?.id === meeting.team.leader_id : false
  const isAuthor = existingMinutes ? user?.id === existingMinutes.author_id : isLeader

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!content.trim() || content.trim().length < 3) {
      setErrorMessage(t('minutes.contentRequired', 'يرجى كتابة نص المحضر بشكل وافٍ (3 أحرف كحد أدنى)'))
      return
    }

    try {
      if (isEditing && existingMinutes) {
        await updateMutation.mutateAsync({ content: content.trim() })
      } else {
        await createMutation.mutateAsync({ content: content.trim() })
      }
      navigate(`/meetings/${numMeetingId}/minutes`)
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        t('minutes.errorSaving', 'فشل حفظ محضر الاجتماع. الرجاء المحاولة مرة أخرى.')
      setErrorMessage(msg)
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

  if (isLoadingMeeting || isLoadingMinutes) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <AdminNav />
        <main className="flex-1 max-w-4xl w-full mx-auto p-8">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 animate-pulse space-y-4">
            <div className="h-6 bg-slate-200 rounded-md w-1/3" />
            <div className="h-64 bg-slate-100 rounded-xl w-full" />
          </div>
        </main>
      </div>
    )
  }

  // Guard: Must be leader for new minutes, or author for existing minutes (FR-29, FR-29b)
  if (!isAuthor && !isLeader) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <AdminNav />
        <main className="flex-1 max-w-4xl w-full mx-auto p-8 flex items-center justify-center">
          <div className="bg-white border border-rose-200 rounded-2xl p-8 text-center max-w-md shadow-sm">
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              {t('minutes.restrictedTitle', 'الصلاحية لقائد الفريق فقط')}
            </h2>
            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
              {t(
                'minutes.restrictedNotice',
                'وفقاً للائحة النظام الأكاديمي (FR-29 و FR-29ب)، قائد الفريق هو المخول الوحيد بكتابة وتعديل محضر الاجتماع.'
              )}
            </p>
            <Link
              to={`/meetings/${numMeetingId}/minutes`}
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition-colors"
            >
              {t('common.back', 'العودة للمحضر')}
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
          <Link to={`/meetings/${numMeetingId}/minutes`} className="hover:text-blue-700 transition-colors">
            {t('minutes.title', 'محضر الاجتماع')}
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-semibold">
            {isEditing ? t('minutes.editTitle', 'تعديل المحضر') : t('minutes.writeTitle', 'تدوين محضر جديد')}
          </span>
        </div>

        {/* Page Title & Status */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4" />
            <span>
              {isEditing
                ? t('minutes.editingBadge', 'تعديل مسجل في سجل التدقيق (FR-29ب)')
                : t('minutes.writingBadge', 'تدوين المحضر بواسطة قائد الفريق (FR-29)')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {isEditing
              ? t('minutes.editHeader', 'تعديل محضر الاجتماع الأكاديمي')
              : t('minutes.writeHeader', 'تدوين محضر الاجتماع الأكاديمي')}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {meeting?.title} - {formatDate(meeting?.starts_at)}
          </p>
        </div>

        {errorMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Editor Column */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-800">
                    {t('minutes.contentLabel', 'نص المحضر والاتفاقيات والقرارات')} *
                  </label>
                  <span className="text-[11px] text-slate-400 font-mono">
                    {content.length} {t('minutes.characters', 'حرف')}
                  </span>
                </div>
                <textarea
                  rows={14}
                  value={content}
                  onChange={(e) => setEditedContent(e.target.value)}
                  placeholder={`1. ما تم استعراضه ومناقشته:\n- ...\n\n2. توجيهات وملاحظات المشرف:\n- ...\n\n3. المهام والتكليفات الموزعة على أعضاء الفريق:\n- ...\n\n4. الموعد المستهدف للتسليم القادم:\n- ...`}
                  className="w-full p-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent leading-relaxed placeholder:text-slate-400 font-sans"
                  required
                />
              </div>

              {/* Policy Audit Notice (FR-29b) */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold text-slate-800 block mb-0.5">
                    {t('minutes.auditNoticeTitle', 'ضمان النزاهة وسجل التدقيق (FR-29ب / FR-40):')}
                  </span>
                  {t(
                    'minutes.auditNoticeDesc',
                    'يتم تسجيل أي تعديل يطرأ على نص المحضر تلقائياً في سجل التدقيق الأكاديمي غير القابل للتعديل، مع الاحتفاظ بهوية الكاتب والتوقيت الدقيق.'
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <Link
                  to={`/meetings/${numMeetingId}/minutes`}
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors"
                >
                  {t('common.cancel', 'إلغاء')}
                </Link>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 transition-colors shadow-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {createMutation.isPending || updateMutation.isPending
                      ? t('common.saving', 'جاري الحفظ...')
                      : isEditing
                      ? t('minutes.saveEditBtn', 'حفظ التعديلات وتسجيلها')
                      : t('minutes.publishBtn', 'حفظ ونشر المحضر')}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Guidance Tips Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center gap-2 text-blue-700 font-bold text-sm mb-3">
                <Info className="w-4 h-4" />
                <span>{t('minutes.guideTitle', 'دليل تدوين المحضر الأكاديمي')}</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-2.5 leading-relaxed list-disc list-inside">
                <li>
                  <strong className="text-slate-800">نصي فقط (FR-29ج):</strong> لا يتم إرفاق ملفات،
                  بل يُدون الملخص نصياً لسهولة القراءة والبحث.
                </li>
                <li>
                  <strong className="text-slate-800">مهام واضحة:</strong> حدد المهام المكلف بها كل
                  عضو من أعضاء الفريق بدقة.
                </li>
                <li>
                  <strong className="text-slate-800">تعقيب المشرف:</strong> سيتمكن المشرف لاحقاً من
                  إضافة ملاحظة توجيهية رسمية معتمدة على المحضر (FR-29أ).
                </li>
              </ul>
            </div>

            {meeting && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-xs space-y-2 text-slate-600">
                <span className="font-bold text-slate-800 block">
                  {t('meetings.teamLabel', 'بيانات الاجتماع')}:
                </span>
                <div>{meeting.title}</div>
                <div>{formatDate(meeting.starts_at)}</div>
                {meeting.team && <div>{meeting.team.name}</div>}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
