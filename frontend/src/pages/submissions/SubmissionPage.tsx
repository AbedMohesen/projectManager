import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/services/apiClient'
import {
  useStageSubmission,
  useSubmitDeliverableMutation,
  useRevisionRequests,
  useRequestRevisionMutation,
  useCancelRevisionMutation,
} from '@/hooks/useSubmissions'
import {
  useStageEvaluation,
  useSaveEvaluationMutation,
  useApproveEvaluationMutation,
} from '@/hooks/useEvaluations'
import { useAuth } from '@/hooks/useAuth'
import { SubmissionForm } from '@/components/submission/SubmissionForm'
import { SubmissionVersionList } from '@/components/submission/SubmissionVersionList'
import { RevisionRequestModal } from '@/components/submission/RevisionRequestModal'
import { RevisionList } from '@/components/submission/RevisionList'
import { EvaluationCard } from '@/components/evaluation/EvaluationCard'
import { EvaluationForm } from '@/components/evaluation/EvaluationForm'
import { Badge } from '@/components/ui/Badge'
import {
  ArrowRight,
  Calendar,
  Clock,
  Scale,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  History,
  RotateCcw,
  Award,
} from 'lucide-react'
import type { Stage } from '@/types/stage'
import type { SaveEvaluationPayload } from '@/types/evaluation'

export default function SubmissionPage() {
  const { stageId: stageIdParam } = useParams<{ stageId: string }>()
  const stageId = Number(stageIdParam)
  const { user } = useAuth()

  const [activeTab, setActiveTab] = useState<'submit' | 'history' | 'revisions' | 'evaluation'>('submit')
  const [successToast, setSuccessToast] = useState<string | null>(null)
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false)

  // User role flags
  const roleName = user?.role?.name
  const isAdmin = roleName === 'admin'
  const isCoordinator = roleName === 'coordinator'
  const isSupervisor = roleName === 'supervisor'

  // Fetch Stage details
  const { data: stage, isLoading: isStageLoading } = useQuery<Stage>({
    queryKey: ['stage', stageId],
    queryFn: async () => {
      const res = await apiClient.get<{ data: Stage }>(`/v1/stages/${stageId}`)
      return res.data.data
    },
    enabled: Boolean(stageId),
  })

  // Fetch Submission & Versions
  const { data: submission, isLoading: isSubmissionLoading, refetch } = useStageSubmission(stageId)
  const submitMutation = useSubmitDeliverableMutation(stageId)

  // Revision requests queries & mutations
  const { data: revisionRequests = [], refetch: refetchRevisions } = useRevisionRequests(submission?.id)
  const requestRevisionMutation = useRequestRevisionMutation(stageId, submission?.id || 0)
  const cancelRevisionMutation = useCancelRevisionMutation(stageId, submission?.id || 0)

  const isPastDue = stage?.due_at ? new Date() > new Date(stage.due_at) : false
  const isLocked = stage?.is_locked || submission?.status === 'locked'

  const canRequestRevision = (isSupervisor || isCoordinator || isAdmin) && Boolean(submission) && !isLocked

  const openRevisionRequest = revisionRequests.find((r) => r.status === 'open') || submission?.openRevisionRequest

  const handleSubmit = async (data: { file: File | null; text_content: string; external_url: string }) => {
    await submitMutation.mutateAsync({
      file: data.file,
      text_content: data.text_content,
      external_url: data.external_url,
    })
    setSuccessToast('تم حفظ التسليم وتحديث النسخ بنجاح!')
    await refetch()
    await refetchRevisions()
    setTimeout(() => setSuccessToast(null), 5000)
  }

  const handleRequestRevisionSubmit = async (notes: string) => {
    if (!submission?.id) return
    await requestRevisionMutation.mutateAsync({ notes })
    setSuccessToast('تم إرسال طلب التعديل وتنبيه الفريق بنجاح!')
    await refetch()
    await refetchRevisions()
    setTimeout(() => setSuccessToast(null), 5000)
  }

  const handleCancelRevision = async (requestId: number, reason?: string) => {
    await cancelRevisionMutation.mutateAsync({ requestId, reason })
    setSuccessToast('تم إلغاء طلب التعديل بنجاح.')
    await refetch()
    await refetchRevisions()
    setTimeout(() => setSuccessToast(null), 5000)
  }

  // Stage Evaluation queries & mutations (FR-24..26)
  const { data: evaluation, refetch: refetchEvaluation } = useStageEvaluation(stageId)
  const saveEvaluationMutation = useSaveEvaluationMutation(stageId)
  const approveEvaluationMutation = useApproveEvaluationMutation(stageId)

  const isAssignedSupervisor =
    isSupervisor &&
    Boolean(user?.supervisor_profile_id) &&
    stage?.team?.supervisor_id === user?.supervisor_profile_id

  const handleSaveEvaluation = async (payload: SaveEvaluationPayload) => {
    await saveEvaluationMutation.mutateAsync(payload)
    await refetchEvaluation()
    setSuccessToast(
      payload.status === 'approved'
        ? 'تم اعتماد التقييم ونشره للفريق بنجاح.'
        : 'تم حفظ مسودة التقييم بنجاح.'
    )
    setTimeout(() => setSuccessToast(null), 5000)
  }

  const handleApproveEvaluation = async () => {
    if (evaluation?.id) {
      await approveEvaluationMutation.mutateAsync(evaluation.id)
      await refetchEvaluation()
      setSuccessToast('تم اعتماد التقييم ونشره للفريق بنجاح.')
      setTimeout(() => setSuccessToast(null), 5000)
    }
  }

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'غير محدد'
    try {
      return new Date(dateStr).toLocaleString('ar-SA', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    } catch {
      return dateStr
    }
  }

  if (isStageLoading || isSubmissionLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-8 h-8 border-3 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs text-slate-500 font-semibold">جارٍ تحميل بيانات المرحلة والتسليم...</p>
        </div>
      </div>
    )
  }

  if (!stage) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center max-w-md">
          <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900">المرحلة غير موجودة</h3>
          <p className="text-xs text-slate-500 mt-1">تعذر العثور على المرحلة المحددة أو ليس لديك صلاحية الوصول.</p>
          <Link
            to="/my-team"
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-800 text-white text-xs font-semibold"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة لصفحة فريقي</span>
          </Link>
        </div>
      </div>
    )
  }

  const versions = submission?.versions || []

  return (
    <div className="min-h-screen bg-slate-50">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Breadcrumb & Navigation */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
            <Link to={`/teams/${stage.team_id}/stages`} className="hover:text-blue-700 transition-colors">
              مراحل المشروع
            </Link>
            <span>/</span>
            <span className="text-blue-700">{stage.name}</span>
            <span>/</span>
            <span className="text-slate-800">التسليم والمخرجات</span>
          </div>

          <div className="flex items-center gap-2">
            {canRequestRevision && (
              <button
                type="button"
                onClick={() => setIsRevisionModalOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 px-3.5 py-1.5 rounded-xl shadow-2xs transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-700" />
                <span>طلب تعديل التسليم (FR-23)</span>
              </button>
            )}

            <Link
              to={`/teams/${stage.team_id}/stages`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs transition-colors"
            >
              <ArrowRight className="w-3.5 h-3.5" />
              <span>العودة للمراحل</span>
            </Link>
          </div>
        </div>

        {/* Success Alert */}
        {successToast && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successToast}</span>
          </div>
        )}

        {/* Open Revision Request Banner (FR-23, US-024) */}
        {openRevisionRequest && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 space-y-2 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <RotateCcw className="w-4 h-4 text-amber-700 shrink-0" />
                <span>طلب تعديل مفتوح من المشرف الأكاديمي (FR-23)</span>
              </div>
              <Badge variant="warning" className="text-[10px] font-semibold">
                مطلوب استكمال التعديلات
              </Badge>
            </div>

            <p className="text-xs text-amber-800 leading-relaxed bg-white/70 p-3 rounded-xl border border-amber-200 font-sans">
              <strong>ملاحظات المشرف: </strong>
              {openRevisionRequest.notes}
            </p>

            <p className="text-[11px] text-amber-700">
              💡 بمجرد رفع نسخة جديدة أو تعديل البيانات أدناه، سيتم إغلاق طلب التعديل تلقائياً كـ (محلول).
            </p>
          </div>
        )}

        {/* Stage Overview Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100">
                  فريق: {stage.team?.name || `#${stage.team_id}`}
                </span>
                {stage.is_locked ? (
                  <Badge variant="neutral" className="px-2 py-0.5 text-[11px]">
                    <Lock className="w-3 h-3 me-1 inline text-slate-500" />
                    المرحلة مقفلة
                  </Badge>
                ) : (
                  <Badge variant="success" className="px-2 py-0.5 text-[11px]">
                    <Unlock className="w-3 h-3 me-1 inline text-emerald-600" />
                    المرحلة جارية ومفتوحة
                  </Badge>
                )}
              </div>
              <h1 className="text-xl font-bold text-slate-900">{stage.name}</h1>
              {stage.description && (
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{stage.description}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center min-w-24">
                <p className="text-[10px] font-semibold text-slate-500 flex items-center justify-center gap-1">
                  <Scale className="w-3 h-3 text-slate-400" />
                  الوزن النسبي
                </p>
                <p className="text-base font-bold text-slate-900 mt-0.5">{stage.weight}%</p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center min-w-32">
                <p className="text-[10px] font-semibold text-slate-500 flex items-center justify-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  الموعد النهائي
                </p>
                <p className={`text-xs font-bold mt-0.5 ${isPastDue ? 'text-amber-700' : 'text-slate-900'}`}>
                  {formatDate(stage.due_at)}
                </p>
              </div>
            </div>
          </div>

          {/* Current Status Snippet */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
            <div className="flex items-center gap-3">
              <span className="text-slate-500">حالة التسليم:</span>
              {submission ? (
                <div className="flex items-center gap-2">
                  {submission.status === 'revision_requested' ? (
                    <Badge variant="warning" className="px-2.5 py-0.5">
                      <RotateCcw className="w-3 h-3 me-1 inline text-amber-600" />
                      مطلوب تعديلات (FR-23)
                    </Badge>
                  ) : (
                    <Badge variant="success" className="px-2.5 py-0.5">
                      <CheckCircle2 className="w-3 h-3 me-1 inline" />
                      تم تقديم التسليم
                    </Badge>
                  )}

                  {submission.is_late && (
                    <Badge variant="warning" className="px-2 py-0.5 text-[10px]">
                      مُسلَّم متأخر (FR-20)
                    </Badge>
                  )}
                </div>
              ) : (
                <Badge variant="warning" className="px-2.5 py-0.5">
                  بانتظار التسليم
                </Badge>
              )}
            </div>

            {submission?.submitted_at && (
              <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>آخر تحديث: {formatDate(submission.submitted_at)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Existing Content Preview (If any text or URL) */}
        {submission && (submission.external_url || submission.text_content) && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h4 className="text-xs font-bold text-slate-800">بيانات المخرج المسلّم حالياً</h4>
            
            {submission.external_url && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-500 font-semibold">الرابط الخارجي:</span>
                <a
                  href={submission.external_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-700 hover:underline font-semibold inline-flex items-center gap-1"
                >
                  <span className="truncate max-w-md">{submission.external_url}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            )}

            {submission.text_content && (
              <div>
                <span className="text-slate-500 font-semibold text-xs block mb-1">ملاحظات وملخص التسليم:</span>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {submission.text_content}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab Controls */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('submit')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'submit'
                ? 'bg-blue-800 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>نموذج التسليم ورفع المخرجات</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'bg-blue-800 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>سجل النسخ المعتمدة ({versions.length} من 2)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('revisions')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'revisions'
                ? 'bg-blue-800 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>طلبات التعديل ({revisionRequests.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('evaluation')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'evaluation'
                ? 'bg-blue-800 text-white shadow-xs'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>التقييم المرحلي (FR-24..26)</span>
            {evaluation?.status === 'approved' && (
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            )}
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'submit' && (
          <div className="space-y-6">
            <SubmissionForm
              stageId={stageId}
              isLocked={isLocked}
              isPastDue={isPastDue}
              existingSubmission={submission}
              onSubmit={handleSubmit}
              isSubmitting={submitMutation.isPending}
            />

            {/* Versions snippet */}
            {versions.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-700">النسخ المتوفرة حالياً للتنزيل (FR-22):</h3>
                <SubmissionVersionList versions={versions} />
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <SubmissionVersionList versions={versions} />
        )}

        {activeTab === 'revisions' && (
          <RevisionList
            revisionRequests={revisionRequests}
            canManage={isSupervisor || isCoordinator || isAdmin}
            onCancel={handleCancelRevision}
            isCancelling={cancelRevisionMutation.isPending}
          />
        )}

        {activeTab === 'evaluation' && (
          <div className="space-y-6">
            {isAssignedSupervisor && (
              <EvaluationForm
                stage={stage}
                existingEvaluation={evaluation}
                onSubmit={handleSaveEvaluation}
                isSubmitting={saveEvaluationMutation.isPending}
              />
            )}
            <EvaluationCard
              evaluation={evaluation ?? null}
              stage={stage}
              isSupervisor={isAssignedSupervisor}
              onApprove={handleApproveEvaluation}
              isApproving={approveEvaluationMutation.isPending}
            />
          </div>
        )}

        {/* Supervisor Request Revision Modal (FR-23) */}
        <RevisionRequestModal
          isOpen={isRevisionModalOpen}
          onClose={() => setIsRevisionModalOpen(false)}
          onSubmit={handleRequestRevisionSubmit}
          isSubmitting={requestRevisionMutation.isPending}
        />
      </main>
    </div>
  )
}
