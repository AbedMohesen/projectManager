import React, { useState, useEffect } from 'react'
import type { Stage } from '@/types/stage'
import type { Evaluation, SaveEvaluationPayload } from '@/types/evaluation'
import { ScoreInput } from './ScoreInput'
import {
  Save,
  CheckCircle,
  FileCheck2,
  AlertCircle,
  ShieldCheck,
  MessageSquare,
  HelpCircle,
} from 'lucide-react'

interface EvaluationFormProps {
  stage: Stage
  existingEvaluation?: Evaluation | null
  onSubmit: (payload: SaveEvaluationPayload) => Promise<void>
  isSubmitting?: boolean
}

export const EvaluationForm: React.FC<EvaluationFormProps> = ({
  stage,
  existingEvaluation,
  onSubmit,
  isSubmitting = false,
}) => {
  const [scoreNumeric, setScoreNumeric] = useState<number | null>(
    existingEvaluation?.score_numeric ? parseFloat(String(existingEvaluation.score_numeric)) : null
  )
  const [passFail, setPassFail] = useState<boolean | null>(
    existingEvaluation?.pass_fail ?? null
  )
  const [comments, setComments] = useState<string>(
    existingEvaluation?.comments ?? ''
  )
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    if (existingEvaluation) {
      setScoreNumeric(
        existingEvaluation.score_numeric ? parseFloat(String(existingEvaluation.score_numeric)) : null
      )
      setPassFail(existingEvaluation.pass_fail ?? null)
      setComments(existingEvaluation.comments ?? '')
    }
  }, [existingEvaluation])

  const validate = (targetStatus: 'draft' | 'approved'): boolean => {
    setError(null)
    setSuccessMessage(null)

    if (stage.evaluation_type === 'pass_fail') {
      if (targetStatus === 'approved' && passFail === null) {
        setError('يرجى تحديد نتيجة الاجتياز (Pass أو Fail) لاعتماد التقييم.')
        return false
      }
    } else if (stage.evaluation_type === 'numeric') {
      if (targetStatus === 'approved' && (scoreNumeric === null || isNaN(scoreNumeric))) {
        setError('يرجى إدخال درجة رقمية بين 0 و 100 لاعتماد التقييم.')
        return false
      }
      if (scoreNumeric !== null && (scoreNumeric < 0 || scoreNumeric > 100)) {
        setError('الدرجة المدخلة خارج النطاق المسموح (0 - 100).')
        return false
      }
    }

    return true
  }

  const handleSubmit = async (targetStatus: 'draft' | 'approved') => {
    if (!validate(targetStatus)) return

    try {
      const payload: SaveEvaluationPayload = {
        status: targetStatus,
        comments: comments.trim() || null,
        ...(stage.evaluation_type === 'pass_fail'
          ? { pass_fail: passFail, score_numeric: null }
          : { score_numeric: scoreNumeric, pass_fail: null }),
      }

      await onSubmit(payload)
      setSuccessMessage(
        targetStatus === 'approved'
          ? 'تم اعتماد التقييم ونشره للفريق بنجاح.'
          : 'تم حفظ مسودة التقييم بنجاح.'
      )
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.score_numeric?.[0] ||
        err?.response?.data?.errors?.pass_fail?.[0] ||
        'حدث خطأ أثناء حفظ التقييم.'
      setError(msg)
    }
  }

  const isApproved = existingEvaluation?.status === 'approved'

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-slate-100 bg-gradient-to-r from-slate-50/70 to-indigo-50/30">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                رصد وتقييم المرحلة الأكاديمية (FR-24)
              </h3>
              <p className="text-xs text-slate-500">
                تقييم المشرف الأكاديمي المباشر لمخرجات فريق المشروع
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-indigo-100 text-indigo-800">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            فصل السلطات مفعل
          </div>
        </div>
      </div>

      {/* Form Body */}
      <div className="p-6 space-y-6">
        {/* Alerts */}
        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block">تعذر إكمال العملية:</span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {successMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2.5">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Score / Grade Input */}
        <ScoreInput
          evaluationType={stage.evaluation_type}
          scoreNumeric={scoreNumeric}
          passFail={passFail}
          onChangeNumeric={setScoreNumeric}
          onChangePassFail={setPassFail}
          disabled={isSubmitting}
        />

        {/* Comments Textarea */}
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-slate-500" />
            ملاحظات وتوجيهات المشرف (FR-25أ)
            <span className="text-xs font-normal text-slate-400 mr-auto">
              (اختياري، درجة واحدة وملاحظات)
            </span>
          </label>
          <textarea
            rows={4}
            disabled={isSubmitting}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="اكتب توجيهاتك أو ملاحظاتك الأكاديمية للفريق حول المخرجات والتسليم..."
            className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-slate-800 text-sm placeholder:text-slate-400 transition"
          />
        </div>

        {/* Regulatory Note */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 flex items-start gap-2.5">
          <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            وفقاً لـ <strong>FR-26</strong>: تظل المسودة سرية ومحجوبة عن الطلاب لحين الضغط على <strong>اعتماد التقييم رسمياً</strong>.
            كل عملية حفظ أو اعتماد تُسجّل تلقائياً في سجل التدقيق الأكاديمي.
          </p>
        </div>

        {/* Actions */}
        <div className="pt-2 flex items-center justify-end gap-3 flex-wrap">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit('draft')}
            className="px-5 py-2.5 rounded-xl border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm transition shadow-2xs flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-slate-500" />
            {isSubmitting ? 'جارِ الحفظ...' : 'حفظ كمسودة (Draft)'}
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleSubmit('approved')}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition shadow-sm shadow-indigo-600/20 flex items-center gap-2 disabled:opacity-50"
          >
            <CheckCircle className="w-4 h-4" />
            {isSubmitting
              ? 'جارِ الاعتماد...'
              : isApproved
              ? 'تحديث واعتماد التقييم'
              : 'اعتماد التقييم رسمياً (Approve)'}
          </button>
        </div>
      </div>
    </div>
  )
}
