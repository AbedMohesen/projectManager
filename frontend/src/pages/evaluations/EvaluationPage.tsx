import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/services/apiClient'
import { useAuth } from '@/hooks/useAuth'
import {
  useStageEvaluation,
  useSaveEvaluationMutation,
  useApproveEvaluationMutation,
} from '@/hooks/useEvaluations'
import { useStageSubmission } from '@/hooks/useSubmissions'
import { EvaluationCard } from '@/components/evaluation/EvaluationCard'
import { EvaluationForm } from '@/components/evaluation/EvaluationForm'
import { Badge } from '@/components/ui/Badge'
import {
  ArrowRight,
  FileCheck2,
  Calendar,
  Clock,
  Scale,
  ExternalLink,
  FileText,
  Download,
  AlertCircle,
  Award,
  ChevronLeft,
} from 'lucide-react'
import type { Stage } from '@/types/stage'
import type { SaveEvaluationPayload } from '@/types/evaluation'

export default function EvaluationPage() {
  const { stageId: stageIdParam } = useParams<{ stageId: string }>()
  const stageId = Number(stageIdParam)
  const { user } = useAuth()

  // Role checks
  const roleName = user?.role?.name
  const isSupervisor = roleName === 'supervisor'

  // Fetch Stage
  const { data: stage, isLoading: isStageLoading } = useQuery<Stage>({
    queryKey: ['stage', stageId],
    queryFn: async () => {
      const res = await apiClient.get<{ data: Stage }>(`/v1/stages/${stageId}`)
      return res.data.data
    },
    enabled: Boolean(stageId),
  })

  // Fetch Submission
  const { data: submission, isLoading: isSubmissionLoading } = useStageSubmission(stageId)

  // Fetch Evaluation
  const { data: evaluation, isLoading: isEvaluationLoading } = useStageEvaluation(stageId)

  // Mutations
  const saveMutation = useSaveEvaluationMutation(stageId)
  const approveMutation = useApproveEvaluationMutation(stageId)

  const handleSaveEvaluation = async (payload: SaveEvaluationPayload) => {
    await saveMutation.mutateAsync(payload)
  }

  const handleApproveEvaluation = async () => {
    if (evaluation?.id) {
      await approveMutation.mutateAsync(evaluation.id)
    }
  }

  if (isStageLoading || isEvaluationLoading || isSubmissionLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">جاري تحميل بيانات التقييم والمرحلة...</p>
        </div>
      </div>
    )
  }

  if (!stage) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 flex items-center justify-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center shadow-xs">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">المرحلة غير موجودة</h2>
          <p className="text-sm text-slate-500 mb-6">
            تعذر العثور على بيانات المرحلة المطلوبة أو تم حذفها.
          </p>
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

  // Check if current user is the assigned supervisor of the team
  const isAssignedSupervisor = Boolean(
    isSupervisor &&
    user?.supervisor_profile_id &&
    stage.team?.supervisor_id === user.supervisor_profile_id
  )

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-16">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to={`/stages/${stageId}/submissions`}
              className="p-2 rounded-xl hover:bg-slate-100 text-slate-600 transition"
              title="العودة لصفحة التسليم"
            >
              <ArrowRight className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">{stage.name}</h1>
                <Badge variant={stage.evaluation_type === 'pass_fail' ? 'info' : 'neutral'}>
                  {stage.evaluation_type === 'pass_fail' ? 'Pass/Fail' : 'رقمي 0-100'}
                </Badge>
              </div>
              <span className="text-xs text-slate-500">
                {stage.team?.name ? `فريق: ${stage.team.name}` : 'تقييم مرحلة المشروع'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {stage.team_id && (
              <Link
                to={`/teams/${stage.team_id}/evaluations`}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100/80 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5"
              >
                <Award className="w-4 h-4" />
                سجل درجات الفريق
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Stage Overview Banner */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              <div>
                <span className="block text-slate-400">الموعد النهائي:</span>
                <span className="font-semibold text-slate-800">
                  {new Date(stage.due_at).toLocaleDateString('ar-SA')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-slate-400" />
              <div>
                <span className="block text-slate-400">وزن المرحلة (FR-25ج):</span>
                <span className="font-semibold text-slate-800">
                  {stage.weight ? `${stage.weight}%` : 'غير محدد'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <div>
                <span className="block text-slate-400">حالة التسليم:</span>
                <span className="font-semibold text-slate-800">
                  {submission ? (
                    <span className="text-emerald-600 font-bold">تم تسليم المخرجات</span>
                  ) : (
                    <span className="text-amber-600 font-bold">لم يتم التسليم بعد</span>
                  )}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-slate-400" />
              <div>
                <span className="block text-slate-400">حالة التقييم:</span>
                <span className="font-semibold text-slate-800">
                  {evaluation ? (
                    evaluation.status === 'approved' ? (
                      <span className="text-emerald-600 font-bold">معتمد رسمياً</span>
                    ) : (
                      <span className="text-amber-600 font-bold">مسودة غير معتمدة</span>
                    )
                  ) : (
                    <span className="text-slate-500">بانتظار الرصد</span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Deliverable Review Card (for Supervisor & Reviewers) */}
        {submission && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                مخرجات تسليم الفريق للمرحلة
              </h3>
              <Link
                to={`/stages/${stageId}/submissions`}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                تفاصيل التسليم والنسخ
                <ChevronLeft className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {submission.text_content && (
                <div className="p-3.5 rounded-xl bg-slate-50 text-xs text-slate-700 leading-relaxed">
                  <span className="font-bold block mb-1 text-slate-900">المحتوى النصي:</span>
                  {submission.text_content}
                </div>
              )}

              {submission.external_url && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-700">رابط المشروع الخارجي:</span>
                  <a
                    href={submission.external_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:underline flex items-center gap-1 font-medium"
                  >
                    {submission.external_url}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              {submission.latestVersion && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 text-xs">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-indigo-600" />
                    <div>
                      <span className="font-bold text-slate-800">
                        {submission.latestVersion.original_filename}
                      </span>
                      <span className="text-slate-400 block text-[11px]">
                        {(submission.latestVersion.size_bytes / 1024 / 1024).toFixed(2)} MB • النسخة {submission.latestVersion.version_number}
                      </span>
                    </div>
                  </div>
                  <a
                    href={`/api/v1/submission-versions/${submission.latestVersion.id}/download`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center gap-1.5 hover:bg-indigo-700 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    تحميل المرفق
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Evaluation Section */}
        <div className="space-y-6">
          {/* If current user is the assigned supervisor: show the interactive grading form */}
          {isAssignedSupervisor && (
            <EvaluationForm
              stage={stage}
              existingEvaluation={evaluation}
              onSubmit={handleSaveEvaluation}
              isSubmitting={saveMutation.isPending}
            />
          )}

          {/* Current Evaluation Card (Visual View) */}
          <EvaluationCard
            evaluation={evaluation ?? null}
            stage={stage}
            isSupervisor={isAssignedSupervisor}
            onApprove={handleApproveEvaluation}
            isApproving={approveMutation.isPending}
          />
        </div>
      </main>
    </div>
  )
}
