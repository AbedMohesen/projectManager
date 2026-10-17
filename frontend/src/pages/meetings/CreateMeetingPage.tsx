import React, { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  CalendarPlus,
  Clock,
  Video,
  Users,
  AlertCircle,
  Bell,
  Sparkles,
  MapPin,
  ExternalLink,
} from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { useCoordinatorTeams } from '@/hooks/useCoordinator'
import { useCreateMeetingMutation } from '@/hooks/useMeetings'
import { useAuthStore } from '@/stores/authStore'
import type { Team } from '@/types/team'

export default function CreateMeetingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const isSupervisor = user?.role?.name === 'supervisor'

  // Fetch supervisor's teams
  const { data: teamsData, isLoading: isLoadingTeams } = useCoordinatorTeams()
  const teams: Team[] = useMemo(() => teamsData ?? [], [teamsData])

  // Form state
  const [selectedTeamId, setSelectedTeamId] = useState<number | ''>('')
  const [title, setTitle] = useState('')
  const [startsAt, setStartsAt] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(10, 0, 0, 0)
    const offset = tomorrow.getTimezoneOffset() * 60000
    return new Date(tomorrow.getTime() - offset).toISOString().slice(0, 16)
  })
  const [endsAt, setEndsAt] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    tomorrow.setHours(11, 0, 0, 0)
    const offset = tomorrow.getTimezoneOffset() * 60000
    return new Date(tomorrow.getTime() - offset).toISOString().slice(0, 16)
  })
  const [meetingUrl, setMeetingUrl] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const activeTeamId = selectedTeamId !== '' ? selectedTeamId : (teams[0]?.id ?? '')
  const selectedTeam = teams.find((tm: Team) => tm.id === Number(activeTeamId))

  const createMutation = useCreateMeetingMutation()


  const handleStartsAtChange = (val: string) => {
    setStartsAt(val)
    if (val) {
      // Auto-set endsAt to val + 1 hour if endsAt is before or equal to val
      const st = new Date(val).getTime()
      const et = new Date(endsAt).getTime()
      if (isNaN(et) || et <= st) {
        const offset = new Date(val).getTimezoneOffset() * 60000
        const newEnd = new Date(st + 60 * 60 * 1000 - offset).toISOString().slice(0, 16)
        setEndsAt(newEnd)
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!activeTeamId) {
      setErrorMessage(t('meetings.selectTeamRequired', 'يرجى اختيار الفريق'))
      return
    }

    if (!title.trim()) {
      setErrorMessage(t('meetings.titleRequired', 'عنوان الاجتماع مطلوب'))
      return
    }

    const startDate = new Date(startsAt)
    const endDate = new Date(endsAt)

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      setErrorMessage(t('meetings.invalidDateTime', 'صيغة التاريخ والوقت غير صالحة'))
      return
    }

    if (endDate <= startDate) {
      setErrorMessage(t('meetings.endAfterStart', 'يجب أن يكون وقت انتهاء الاجتماع بعد وقت البدء'))
      return
    }

    try {
      await createMutation.mutateAsync({
        team_id: Number(activeTeamId),
        title: title.trim(),
        starts_at: startDate.toISOString(),
        ends_at: endDate.toISOString(),
        meeting_url: meetingUrl.trim() ? meetingUrl.trim() : null,
      })

      navigate('/team/meetings')
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        t('meetings.errorCreating', 'فشل حفظ الاجتماع. تحقق من البيانات المدخلة.')
      setErrorMessage(msg)
    }
  }

  if (!isSupervisor) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <AdminNav />
        <main className="flex-1 max-w-4xl w-full mx-auto p-8 flex items-center justify-center">
          <div className="bg-white border border-rose-200 rounded-2xl p-8 text-center max-w-md shadow-sm">
            <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              {t('meetings.unauthorizedTitle', 'صلاحية محددة للمشرفين فقط')}
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              {t(
                'meetings.unauthorizedNotice',
                'وفقاً للمتطلب FR-28، المشرف الأكاديمي فقط هو المخول بجدولة اللقاءات وإدارتها دون الحاجة لموافقة مسبقة.'
              )}
            </p>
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
            {t('meetings.scheduleNew', 'جدولة اجتماع جديد')}
          </span>
        </div>

        {/* Page Title & Badges */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4" />
            <span>{t('meetings.directSchedulingBadge', 'جدولة مباشرة دون موافقة مسبقة (FR-28)')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('meetings.scheduleMeetingHeading', 'جدولة اجتماع إشرافي جديد')}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {t(
              'meetings.scheduleMeetingDesc',
              'حدد الفريق المعني، موعد وتوقيت اللقاء، ورابط المنصة الافتراضية إذا كان الاجتماع عن بُعد.'
            )}
          </p>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Column */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Team Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  {t('meetings.teamLabel', 'فريق المشروع المستهدف')} *
                </label>
                {isLoadingTeams ? (
                  <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
                ) : (
                  <select
                    value={activeTeamId}
                    onChange={(e) => setSelectedTeamId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    required
                  >
                    <option value="" disabled>
                      {t('meetings.selectTeamPlaceholder', '-- اختر فريق المشروع --')}
                    </option>
                    {teams.map((tm: Team) => (
                      <option key={tm.id} value={tm.id}>
                        {tm.name || `فريق #${tm.id}`} (الأعضاء: {tm.active_members_count ?? tm.members?.length ?? 1})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  {t('meetings.titleLabel', 'عنوان وموضوع الاجتماع')} *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: مناقشة متطلبات النظام واعتماد وثيقة المواصفات"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent placeholder:text-slate-400"
                  required
                />
              </div>

              {/* Start & End Times */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    {t('meetings.startsAtLabel', 'وقت بدء الاجتماع')} *
                  </label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => handleStartsAtChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    {t('meetings.endsAtLabel', 'وقت انتهاء الاجتماع')} *
                  </label>
                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              {/* Meeting URL (FR-28c) */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  {t('meetings.urlLabel', 'رابط الاجتماع الافتراضي (اختياري)')}
                </label>
                <div className="relative">
                  <input
                    type="url"
                    value={meetingUrl}
                    onChange={(e) => setMeetingUrl(e.target.value)}
                    placeholder="https://meet.google.com/xyz-abc-def أو https://zoom.us/..."
                    className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent placeholder:text-slate-400"
                  />
                  <Video className="w-5 h-5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
                  {t(
                    'meetings.urlHelperRule',
                    'وفقاً للمتطلب FR-28ج: إدخال يدوي اختياري من قبل المشرف، ولن يتم توليد رابط تلقائياً. في حال عدم إدخاله، يُعد اللقاء حضورياً في الجامعة.'
                  )}
                </p>
              </div>

              {/* Policy alert info */}
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-900 flex items-start gap-2.5">
                <Bell className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  {t(
                    'meetings.notificationNotice',
                    'وفقاً للمتطلب FR-28أ: بمجرد الحفظ، سيتلقى كافة أعضاء الفريق إشعاراً فورياً على المنصة بالموعد والمحاور ورابط الاجتماع.'
                  )}
                </p>
              </div>

              {/* Form buttons */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <Link
                  to="/team/meetings"
                  className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors"
                >
                  {t('common.cancel', 'إلغاء')}
                </Link>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold disabled:opacity-50 transition-colors shadow-xs"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>
                    {createMutation.isPending
                      ? t('common.saving', 'جاري الحفظ والجدولة...')
                      : t('meetings.confirmSchedule', 'جدولة الاجتماع وإشعار الفريق')}
                  </span>
                </button>
              </div>
            </form>
          </div>

          {/* Live Preview Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {t('meetings.previewHeading', 'معاينة بطاقة الاجتماع لأعضاء الفريق')}
            </div>

            <div className="bg-white border border-blue-200 rounded-2xl p-5 shadow-xs relative overflow-hidden">
              <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-blue-600 to-indigo-600" />

              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{t('meetings.scheduled', 'مجدول')}</span>
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {startsAt
                    ? new Date(startsAt).toLocaleDateString('ar-EG', {
                        month: 'short',
                        day: 'numeric',
                      })
                    : ''}
                </span>
              </div>

              <h4 className="text-base font-bold text-slate-900 mb-2">
                {title.trim() || 'عنوان الاجتماع المقترح'}
              </h4>

              <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-3">
                <Users className="w-3.5 h-3.5 text-blue-600" />
                <span className="font-semibold text-slate-800">
                  {selectedTeam?.name || `فريق #${selectedTeamId || '...'}`}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 mb-3 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-medium text-slate-700">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {startsAt ? new Date(startsAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                    {' - '}
                    {endsAt ? new Date(endsAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                  </span>
                </div>
              </div>

              {meetingUrl.trim() ? (
                <div className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold border border-blue-200">
                  <Video className="w-4 h-4" />
                  <span>{t('meetings.joinNow', 'الانضمام للاجتماع')}</span>
                  <ExternalLink className="w-3 h-3 opacity-70" />
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 text-slate-500 text-xs border border-slate-200">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{t('meetings.inPersonNotice', 'لقاء حضوري بالجامعة')}</span>
                </div>
              )}
            </div>

            {/* Quick Tips Box */}
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs space-y-2">
              <span className="font-bold block text-amber-950">
                {t('meetings.tipsTitle', 'إرشادات الإشراف الأكاديمي:')}
              </span>
              <ul className="list-disc list-inside space-y-1 text-slate-700 leading-relaxed">
                <li>يمكنك تعديل توقيت الاجتماع في أي وقت لاحق وسيتلقى الفريق إشعاراً فورياً.</li>
                <li>في حال إلغاء الاجتماع، لن يُحذف السجل بل ستتحول حالته إلى "ملغي" لضمان التوثيق.</li>
                <li>يُنصح بمشاركة محاور النقاش المطلوبة مسبقاً عبر قناة محادثة الفريق.</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
