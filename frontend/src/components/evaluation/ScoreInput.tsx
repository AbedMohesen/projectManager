import React from 'react'
import type { EvaluationType } from '@/types/stage'
import { CheckCircle2, XCircle, Award, AlertCircle } from 'lucide-react'

interface ScoreInputProps {
  evaluationType: EvaluationType
  scoreNumeric: number | null
  passFail: boolean | null
  onChangeNumeric: (score: number | null) => void
  onChangePassFail: (result: boolean | null) => void
  disabled?: boolean
  error?: string
}

export const ScoreInput: React.FC<ScoreInputProps> = ({
  evaluationType,
  scoreNumeric,
  passFail,
  onChangeNumeric,
  onChangePassFail,
  disabled = false,
  error,
}) => {
  if (evaluationType === 'pass_fail') {
    return (
      <div className="space-y-3">
        <label className="block text-sm font-semibold text-slate-800">
          نتيجة التقييم المرحلي (FR-25: Pass / Fail) <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-2 gap-4">
          {/* Pass Option */}
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChangePassFail(true)}
            className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all font-medium ${
              passFail === true
                ? 'border-emerald-500 bg-emerald-50/70 text-emerald-800 shadow-sm shadow-emerald-500/10'
                : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <CheckCircle2
              className={`w-6 h-6 ${
                passFail === true ? 'text-emerald-600' : 'text-slate-400'
              }`}
            />
            <div className="text-right">
              <span className="block text-base font-bold">اجتياز (Pass)</span>
              <span className="text-xs text-slate-500">المشروع مستوفٍ لمتطلبات المرحلة</span>
            </div>
          </button>

          {/* Fail Option */}
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChangePassFail(false)}
            className={`flex items-center justify-center gap-3 p-4 rounded-xl border-2 transition-all font-medium ${
              passFail === false
                ? 'border-rose-500 bg-rose-50/70 text-rose-800 shadow-sm shadow-rose-500/10'
                : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <XCircle
              className={`w-6 h-6 ${
                passFail === false ? 'text-rose-600' : 'text-slate-400'
              }`}
            />
            <div className="text-right">
              <span className="block text-base font-bold">إخفاق (Fail)</span>
              <span className="text-xs text-slate-500">المخرجات غير كافية أو غير مقبولة</span>
            </div>
          </button>
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5 mt-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </p>
        )}
      </div>
    )
  }

  // Numeric evaluation (0-100)
  const getBadgeTier = (score: number) => {
    if (score >= 90) return { label: 'ممتاز', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
    if (score >= 80) return { label: 'جيد جداً', color: 'text-blue-700 bg-blue-50 border-blue-200' }
    if (score >= 70) return { label: 'جيد', color: 'text-cyan-700 bg-cyan-50 border-cyan-200' }
    if (score >= 60) return { label: 'مقبول', color: 'text-amber-700 bg-amber-50 border-amber-200' }
    return { label: 'راسب / دون الحد الأدنى', color: 'text-rose-700 bg-rose-50 border-rose-200' }
  }

  const currentTier = scoreNumeric !== null && !isNaN(scoreNumeric) ? getBadgeTier(scoreNumeric) : null

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-800">
          الدرجة الرقمية (FR-25: من 0 إلى 100) <span className="text-rose-500">*</span>
        </label>
        {currentTier && (
          <span className={`text-xs px-2.5 py-1 rounded-full font-bold border ${currentTier.color}`}>
            {currentTier.label}
          </span>
        )}
      </div>

      <div className="relative rounded-xl shadow-sm">
        <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
          <Award className="w-5 h-5 text-indigo-500" />
        </div>
        <input
          type="number"
          min="0"
          max="100"
          step="0.5"
          disabled={disabled}
          value={scoreNumeric !== null ? scoreNumeric : ''}
          onChange={(e) => {
            const val = e.target.value === '' ? null : parseFloat(e.target.value)
            onChangeNumeric(val)
          }}
          placeholder="أدخل درجة من 0 إلى 100"
          className={`block w-full pr-11 pl-16 py-3 rounded-xl border text-slate-900 font-bold text-lg transition-all focus:outline-none focus:ring-2 ${
            error
              ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200 bg-rose-50/20'
              : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-200 bg-white'
          } ${disabled ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`}
        />
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-sm font-semibold">
          من 100
        </div>
      </div>

      {/* Quick Score Presets */}
      {!disabled && (
        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          <span className="text-xs text-slate-500 ml-1">تعيين سريع:</span>
          {[60, 75, 85, 90, 95, 100].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChangeNumeric(preset)}
              className="text-xs px-2 py-0.5 rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 font-medium transition"
            >
              {preset}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5 mt-1.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  )
}
