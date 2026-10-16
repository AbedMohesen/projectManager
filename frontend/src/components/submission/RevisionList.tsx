import { useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { RotateCcw, Clock, CheckCircle2, XCircle, User, Ban } from 'lucide-react'
import type { SubmissionRevisionRequest } from '@/types/submission'

interface RevisionListProps {
  revisionRequests: SubmissionRevisionRequest[]
  canManage?: boolean
  onCancel?: (requestId: number, reason?: string) => Promise<void>
  isCancelling?: boolean
}

export function RevisionList({
  revisionRequests,
  canManage = false,
  onCancel,
  isCancelling = false,
}: RevisionListProps) {
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [cancelReason, setCancelReason] = useState<string>('')
  const [showCancelPromptId, setShowCancelPromptId] = useState<number | null>(null)

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return '-'
    try {
      return new Date(dateStr).toLocaleString('ar-SA', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    } catch {
      return dateStr
    }
  }

  const handleConfirmCancel = async (id: number) => {
    if (!onCancel) return
    try {
      setCancellingId(id)
      await onCancel(id, cancelReason.trim() || undefined)
      setShowCancelPromptId(null)
      setCancelReason('')
    } finally {
      setCancellingId(null)
    }
  }

  if (revisionRequests.length === 0) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 shadow-xs">
        <RotateCcw className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <h4 className="text-xs font-bold text-slate-700">لا توجد طلبات تعديل</h4>
        <p className="text-[11px] text-slate-500 mt-1">
          لم يقم المشرف بطلب أي تعديلات على هذا التسليم بعد.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {revisionRequests.map((req, idx) => {
        const isOpen = req.status === 'open'
        const isResolved = req.status === 'resolved'
        const isCancelled = req.status === 'cancelled'

        return (
          <div
            key={req.id}
            className={`rounded-2xl border p-5 shadow-xs transition-colors bg-white ${
              isOpen
                ? 'border-amber-300 ring-1 ring-amber-100'
                : isResolved
                ? 'border-emerald-200'
                : 'border-slate-200 opacity-80'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                  طلب #{revisionRequests.length - idx}
                </span>

                {isOpen && (
                  <Badge variant="warning" className="text-[11px]">
                    <Clock className="w-3 h-3 me-1 inline text-amber-600" />
                    مفتوح بانتظار تعديل الفريق
                  </Badge>
                )}

                {isResolved && (
                  <Badge variant="success" className="text-[11px]">
                    <CheckCircle2 className="w-3 h-3 me-1 inline text-emerald-600" />
                    تم التعديل وحل الملاحظات
                  </Badge>
                )}

                {isCancelled && (
                  <Badge variant="neutral" className="text-[11px]">
                    <XCircle className="w-3 h-3 me-1 inline text-slate-400" />
                    تم إلغاء الطلب
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-3 text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <User className="w-3 h-3 text-slate-400" />
                  {req.requestedBy?.name || 'المشرف الأكاديمي'}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {formatDate(req.created_at)}
                </span>
              </div>
            </div>

            {/* Notes Content */}
            <div className="pt-3">
              <span className="text-[11px] font-semibold text-slate-500 block mb-1">
                ملاحظات وتوجيهات المشرف:
              </span>
              <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-wrap bg-slate-50 p-3 rounded-xl border border-slate-100">
                {req.notes}
              </p>
            </div>

            {/* Resolved or Cancelled Details */}
            {isResolved && req.resolved_at && (
              <div className="mt-3 text-[11px] text-emerald-700 flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>تم إغلاق الطلب تلقائياً بعد رفع النسخة المصححة بتاريخ {formatDate(req.resolved_at)}</span>
              </div>
            )}

            {/* Cancel Action */}
            {isOpen && canManage && (
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                {showCancelPromptId === req.id ? (
                  <div className="w-full flex flex-col sm:flex-row items-center gap-2">
                    <input
                      type="text"
                      placeholder="سبب الإلغاء (اختياري)..."
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      className="flex-1 p-2 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none"
                    />
                    <div className="flex items-center gap-1.5 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => handleConfirmCancel(req.id)}
                        disabled={cancellingId === req.id || isCancelling}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                      >
                        {cancellingId === req.id ? 'جارٍ الإلغاء...' : 'تأكيد الإلغاء'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowCancelPromptId(null)}
                        className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded-lg text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                      >
                        تراجع
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCancelPromptId(req.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                  >
                    <Ban className="w-3 h-3" />
                    <span>إلغاء هذا الطلب</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
