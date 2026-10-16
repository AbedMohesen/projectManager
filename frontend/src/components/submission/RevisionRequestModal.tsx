import { useState, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { RotateCcw, AlertTriangle, Send } from 'lucide-react'

interface RevisionRequestModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (notes: string) => Promise<void>
  isSubmitting?: boolean
}

export function RevisionRequestModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}: RevisionRequestModalProps) {
  const [notes, setNotes] = useState('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const trimmed = notes.trim()
    if (!trimmed) {
      setErrorMsg('ملاحظات طلب التعديل إلزامية وفق اللائحة (FR-23، US-024).')
      return
    }

    try {
      await onSubmit(trimmed)
      setNotes('')
      onClose()
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } } }
      setErrorMsg(errObj.response?.data?.message || 'تعذر إرسال طلب التعديل.')
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isSubmitting) {
          setErrorMsg(null)
          onClose()
        }
      }}
      title="طلب تعديل التسليم (FR-23)"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <RotateCcw className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            وفق المتطلب <span className="font-bold">FR-23 (US-024)</span>: يملك المشرف صلاحية طلب تعديل المخرج المسلم بعدد مرات غير محدود. يلزم تدوين ملاحظات توضيحية إلزامية لتمكين أعضاء الفريق من تدارك الملاحظات وإعادة الرفع.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            ملاحظات وتوجيهات التعديل المطلوبة (إلزامي) *
          </label>
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="اذكر بدقة النقاط التي تحتاج تحسيناً أو تعديلاً في هذا المخرج..."
            disabled={isSubmitting}
            required
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700 focus:bg-white resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !notes.trim()}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>جارٍ الإرسال...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>تأكيد إرسال طلب التعديل</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  )
}
