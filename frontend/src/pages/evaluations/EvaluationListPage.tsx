import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/services/apiClient'
import { useAuth } from '@/hooks/useAuth'
import { useTeamEvaluations } from '@/hooks/useEvaluations'
import { Badge } from '@/components/ui/Badge'
import {
  ArrowRight,
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  Scale,
  Calendar,
  FileCheck2,
  ChevronLeft,
  AlertCircle,
  Layers,
} from 'lucide-react'
import type { Team } from '@/types/team'
import type { Stage } from '@/types/stage'

export default function EvaluationListPage() {
  const { teamId: teamIdParam } = useParams<{ teamId: string }>()
  const teamId = Number(teamIdParam)
  const { user } = useAuth()

  // Fetch Team details
  const { data: team, isLoading: isTeamLoading } = useQuery<Team>({
    queryKey: ['team', teamId],
    queryFn: async () => {
      const res = await apiClient.get<{ data: Team }>(`/v1/teams/${teamId}`)
      return res.data.data
    },
    enabled: Boolean(teamId),
  })

  // Fetch Team Stages
  const { data: stages, isLoading: isStagesLoading } = useQuery<Stage[]>({
    queryKey: ['teams', teamId, 'stages'],
    queryFn: async () => {
      const res = await apiClient.get<{ data: Stage[] }>(`/v1/teams/${teamId}/stages`)
      return res.data.data
    },
    enabled: Boolean(teamId),
  })

  // Fetch Team Evaluations
  const { data: evaluations, isLoading: isEvaluationsLoading } = useTeamEvaluations(teamId)

  if (isTeamLoading || isStagesLoading || isEvaluationsLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">جاري تحميل درجات وتقييمات الفريق...</p>
        </div>
      </div>
    )
  }

  if (!team) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex items-center justify-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center shadow-xs">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">الفريق غير موجود</h2>
          <p className="text-sm text-slate-500 mb-6">تعذر العثور على بيانات الفريق المطلوب.</p>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition"
          >
            العودة للرئيسية
          </Link>
        </div>
      </div>
    )
  }

  // Create quick lookup map for evaluations by stage_id
  const evalMap = new Map((evaluations || []).map((e) => [e.stage_id, e]))

  // Calculate statistics
  const stageList = stages || []
  let totalNumericWeightedScore = 0
  let totalNumericWeight = 0
  let _passedCount = 0
  let evaluatedCount = 0

  stageList.forEach((st) => {
    const ev = evalMap.get(st.id)
    if (ev && ev.status === 'approved') {
      evaluatedCount++
      if (st.evaluation_type === 'pass_fail') {
        if (ev.pass_fail) _passedCount++
      } else if (st.evaluation_type === 'numeric' && ev.score_numeric !== null) {
        const score = parseFloat(String(ev.score_numeric))
        const weight = st.weight ? parseFloat(String(st.weight)) : 0
        if (weight > 0) {
          totalNumericWeightedScore += (score * weight) / 100
          totalNumericWeight += weight
        }
      }
    }
  })

  const isSupervisor =
    user?.role?.name === 'supervisor' &&
    user?.supervisor_profile_id &&
    team.supervisor_id === user.supervisor_profile_id

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition"
              title="العودة للرئيسية"
            >
              <ArrowRight className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">
                  سجل التقييمات المرحلية
                </h1>
                <Badge variant="neutral">{team.name || 'فريق التخرج'}</Badge>
              </div>
              <span className="text-xs text-slate-500">
                متابعة الدرجات والتقييمات وفق متطلبات FR-24 إلى FR-26
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={`/teams/${teamId}/stages`}
              className="text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200/80 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5"
            >
              <Layers className="w-4 h-4" />
              مراحل المشروع
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* KPI Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-500 font-semibold block">
                المجموع الموزون للدرجات (FR-25ج)
              </span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-2xl font-black text-slate-900">
                  {totalNumericWeight > 0 ? totalNumericWeightedScore.toFixed(2) : '—'}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {totalNumericWeight > 0 ? `من ${totalNumericWeight}%` : 'لا توجد أوزان'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-500 font-semibold block">المراحل المعتمدة</span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-2xl font-black text-emerald-700">{evaluatedCount}</span>
                <span className="text-xs font-semibold text-slate-400">
                  من أصل {stageList.length} مراحل
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs text-slate-500 font-semibold block">بانتظار التقييم</span>
              <div className="flex items-baseline gap-1 mt-0.5">
                <span className="text-2xl font-black text-amber-700">
                  {stageList.length - evaluatedCount}
                </span>
                <span className="text-xs font-semibold text-slate-400">مرحلة قادمة</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stages & Evaluations List */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">
                جدول تقييم المراحل الأكاديمية للفريق
              </h3>
            </div>
            <span className="text-xs text-slate-500">
              {stageList.length} مراحل مخصصة
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {stageList.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-sm">
                لم يتم تطبيق أي مراحل على هذا الفريق بعد.
              </div>
            ) : (
              stageList.map((st, index) => {
                const ev = evalMap.get(st.id)
                const isApproved = ev?.status === 'approved'
                const isDraft = ev?.status === 'draft'

                return (
                  <div
                    key={st.id}
                    className="p-5 hover:bg-slate-50/60 transition flex items-center justify-between flex-wrap gap-4"
                  >
                    {/* Stage Info */}
                    <div className="flex items-start gap-3 max-w-md">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                        {index + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-slate-900">{st.name}</h4>
                          <span className="text-[11px] px-2 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            {st.evaluation_type === 'pass_fail' ? 'Pass/Fail' : 'رقمي'}
                          </span>
                          {st.weight && (
                            <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                              <Scale className="w-3 h-3" />
                              {st.weight}%
                            </span>
                          )}
                        </div>

                        {st.description && (
                          <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                            {st.description}
                          </p>
                        )}

                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-2">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            الموعد: {new Date(st.due_at).toLocaleDateString('ar-SA')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Evaluation Result */}
                    <div className="flex items-center gap-6">
                      <div className="text-left">
                        {isApproved && ev ? (
                          st.evaluation_type === 'pass_fail' ? (
                            ev.pass_fail ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                اجتياز (Pass)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                                <XCircle className="w-4 h-4 text-rose-600" />
                                إخفاق (Fail)
                              </span>
                            )
                          ) : (
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-black text-slate-900">
                                {ev.score_numeric}
                              </span>
                              <span className="text-xs font-bold text-slate-400">/ 100</span>
                            </div>
                          )
                        ) : isDraft ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3.5 h-3.5" />
                            مسودة داخلية
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-slate-400">
                            بانتظار التقييم
                          </span>
                        )}
                      </div>

                      {/* Action Button */}
                      <Link
                        to={`/stages/${st.id}/evaluation`}
                        className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 transition flex items-center gap-1.5"
                      >
                        {isSupervisor ? 'رصد / تعديل التقييم' : 'عرض التقييم'}
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
