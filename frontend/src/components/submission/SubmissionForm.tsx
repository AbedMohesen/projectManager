import { useState, type FormEvent } from 'react'
import { FileUploader } from './FileUploader'
import { Link2, FileText, Send, AlertTriangle, Lock } from 'lucide-react'
import type { Submission } from '@/types/submission'

interface SubmissionFormProps {
  stageId: number
  isLocked: boolean
  isPastDue: boolean
  existingSubmission?: Submission | null
  onSubmit: (data: { file: File | null; text_content: string; external_url: string }) => Promise<void>
  isSubmitting?: boolean
}

export function SubmissionForm({
  isLocked,
  isPastDue,
  existingSubmission,
  onSubmit,
  isSubmitting = false,
}: SubmissionFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [externalUrl, setExternalUrl] = useState<string>(existingSubmission?.external_url || '')
  const [textContent, setTextContent] = useState<string>(existingSubmission?.text_content || '')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (isLocked) {
      setErrorMsg('المرحلة مقفلة، لا يمكن تقديم تسليمات إلا بعد تمديد الموعد رسمياً.')
      return
    }

    if (!selectedFile && !externalUrl.trim() && !textContent.trim() && !existingSubmission) {
      setErrorMsg('يجب إرفاق ملف، أو إدخال رابط خارجي، أو كتابة ملخص نصي (FR-19).')
      return
    }

    try {
      await onSubmit({
        file: selectedFile,
        text_content: textContent.trim(),
        external_url: externalUrl.trim(),
      })
      setSelectedFile(null)
    } catch (err: unknown) {
      const errObj = err as { response?: { data?: { message?: string } } }
      setErrorMsg(errObj.response?.data?.message || 'حدث خطأ أثناء حفظ التسليم.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-xs">
      <div>
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-700" />
          <span>{existingSubmission ? 'تحديث أو رفع نسخة جديدة (FR-22)' : 'تقديم تسليم جديد للمرحلة'}</span>
        </h3>
        <p className="text-xs text-slate-500 mt-1">
          يمكنك إرفاق ملف التسليم، أو رابط خارجي (مثل GitHub أو Drive)، وملاحظات نصية مرافقة.
        </p>
      </div>

      {isLocked && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>هذه المرحلة مقفلة حالياً. لرفع تعديلات أو مخرجات جديدة، يلزم طلب تمديد رسمي للمهلة من منسق الكلية (FR-23ب).</span>
        </div>
      )}

      {isPastDue && !isLocked && (
        <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">تنبيه الموعد النهائي (FR-20): </span>
            انتهت مهلة هذه المرحلة. سيتم قبول تسليمك ووسمه بأنه <span className="font-bold underline">«متأخر»</span> ليقرر المشرف أثر ذلك، دون أي خصم تلقائي للدرجات.
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. File Upload */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-2">
          ملف التسليم المرفق (اختياري إن وجد رابط أو نص)
        </label>
        <FileUploader
          selectedFile={selectedFile}
          onFileSelect={setSelectedFile}
          disabled={isLocked || isSubmitting}
        />
      </div>

      {/* 2. External URL */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
          <Link2 className="w-3.5 h-3.5 text-slate-500" />
          <span>رابط خارجي للمخرج (GitHub / Google Drive / Figma / فيديو مستضاف)</span>
        </label>
        <input
          type="url"
          value={externalUrl}
          onChange={(e) => setExternalUrl(e.target.value)}
          placeholder="https://github.com/organization/graduation-project"
          disabled={isLocked || isSubmitting}
          className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700 focus:bg-white"
        />
      </div>

      {/* 3. Text Content & Notes */}
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          ملخص التسليم وملاحظات الفريق للمشرف الأكاديمي
        </label>
        <textarea
          rows={3}
          value={textContent}
          onChange={(e) => setTextContent(e.target.value)}
          placeholder="اكتب هنا أي تفاصيل توضيحية حول ما تم إنجازه في هذا التسليم..."
          disabled={isLocked || isSubmitting}
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700 focus:bg-white resize-none"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
        <button
          type="submit"
          disabled={isLocked || isSubmitting}
          className="px-5 py-2.5 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-semibold text-xs shadow-xs inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>جارٍ رفع التسليم...</span>
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              <span>{existingSubmission ? 'حفظ التعديلات ورفع النسخة' : 'تأكيد وإرسال التسليم'}</span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}
