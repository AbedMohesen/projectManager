import React from 'react'
import type { Evaluation } from '@/types/evaluation'
import type { Stage } from '@/types/stage'
import {
  CheckCircle2,
  XCircle,
  Clock,
  UserCheck,
  MessageSquare,
  FileCheck2,
  Calendar,
  Lock,
} from 'lucide-react'

interface EvaluationCardProps {
  evaluation: Evaluation | null
  stage: Stage
  isSupervisor?: boolean
  onApprove?: () => void
  isApproving?: boolean
}

export const EvaluationCard: React.FC<EvaluationCardProps> = ({
  evaluation,
  stage,
  isSupervisor = false,
  onApprove,
  isApproving = false,
}) => {
  if (!evaluation) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center shadow-xs">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <Clock className="w-8 h-8" />
        </div>
        <h4 className="text-base font-bold text-slate-800 mb-1">التقييم قيد الانتظار</h4>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          لم يتم رصد تقييم هذه المرحلة بعد من قبل المشرف الأكاديمي. ستظهر النتيجة والملاحظات هنا فور اعتمادها.
        </p>
      </div>
    )
  }

  const isApproved = evaluation.status === 'approved'
  const isDraft = evaluation.status === 'draft'

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header Banner */}
      <div
        className={`px-6 py-4 border-b flex items-center justify-between flex-wrap gap-3 ${
          isApproved
            ? 'bg-gradient-to-r from-emerald-50/80 to-teal-50/40 border-emerald-100'
            : 'bg-gradient-to-r from-amber-50/80 to-orange-50/40 border-amber-100'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${
              isApproved
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-500 text-white'
            }`}
          >
            {isApproved ? <FileCheck2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              تقييم المرحلة: {stage.name}
            </h3>
            <span className="text-xs text-slate-500">
              {stage.evaluation_type === 'pass_fail' ? 'نظام الاجتياز (Pass/Fail)' : `نظام الدرجات الرقمية (0-100)${stage.weight ? ` - الوزن: ${stage.weight}%` : ''}`}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isDraft && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
              <Lock className="w-3.5 h-3.5" />
              مسودة داخلية (غير معتمدة)
            </span>
          )}

          {isApproved && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              معتمد رسمياً (FR-26)
            </span>
          )}

          {/* Quick Approve button for supervisor if still in draft */}
          {isSupervisor && isDraft && onApprove && (
            <button
              type="button"
              onClick={onApprove}
              disabled={isApproving}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              {isApproving ? 'جارِ الاعتماد...' : 'اعتماد ونشر للفريق'}
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-6 space-y-6">
        {/* Result Display */}
        <div className="flex items-center justify-between p-5 rounded-xl bg-slate-50 border border-slate-200/70">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              النتيجة المسجلة:
            </span>
            {stage.evaluation_type === 'pass_fail' ? (
              <div className="flex items-center gap-2">
                {evaluation.pass_fail ? (
                  <span className="inline-flex items-center gap-2 text-lg font-black text-emerald-700">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    اجتياز بنجاح (Passed)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 text-lg font-black text-rose-700">
                    <XCircle className="w-6 h-6 text-rose-600" />
                    لم يجتز (Failed)
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900 tracking-tight">
                  {evaluation.score_numeric !== null ? evaluation.score_numeric : '—'}
                </span>
                <span className="text-sm font-bold text-slate-400">/ 100</span>
              </div>
            )}
          </div>

          <div className="text-left">
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              المقيّم الأكاديمي:
            </span>
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <UserCheck className="w-4 h-4 text-indigo-600" />
              {evaluation.evaluator?.user?.name || 'المشرف الأكاديمي'}
            </div>
            {evaluation.approved_at && (
              <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-1">
                <Calendar className="w-3.5 h-3.5" />
                تاريخ الاعتماد: {new Date(evaluation.approved_at).toLocaleDateString('ar-SA')}
              </div>
            )}
          </div>
        </div>

        {/* Supervisor Comments / Feedback (FR-25a) */}
        {evaluation.comments ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <MessageSquare className="w-4 h-4 text-indigo-500" />
              ملاحظات وتوجيهات المشرف:
            </div>
            <div className="p-4 rounded-xl bg-indigo-50/40 border border-indigo-100 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {evaluation.comments}
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">
            لا توجد ملاحظات مرفقة مع هذا التقييم.
          </p>
        )}
      </div>
    </div>
  )
}
