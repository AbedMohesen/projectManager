import { useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Download, FileText, Clock, User, ShieldCheck, CheckCircle2 } from 'lucide-react'
import { submissionService } from '@/services/submissionService'
import type { SubmissionVersion } from '@/types/submission'

interface SubmissionVersionListProps {
  versions: SubmissionVersion[]
  isLoading?: boolean
}

export function SubmissionVersionList({ versions, isLoading = false }: SubmissionVersionListProps) {
  const [downloadingId, setDownloadingId] = useState<number | null>(null)

  const handleDownload = async (version: SubmissionVersion) => {
    try {
      setDownloadingId(version.id)
      const access = await submissionService.getDownloadAccess(version.id)

      if (access.download_url) {
        window.open(access.download_url, '_blank')
      } else {
        // Fallback direct window location
        window.location.href = `/api/v1/submission-versions/${version.id}/download`
      }
    } catch (err) {
      console.error('Failed to download version:', err)
      alert('تعذر تحميل الملف أو انتهت صلاحية الرابط الموقّت.')
    } finally {
      setDownloadingId(null)
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const formatDate = (dateStr: string): string => {
    try {
      return new Date(dateStr).toLocaleString('ar-SA', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    } catch {
      return dateStr
    }
  }

  if (isLoading) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <div className="w-6 h-6 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-xs text-slate-500">جارٍ تحميل سجل النسخ...</p>
      </div>
    )
  }

  if (versions.length === 0) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <h4 className="text-xs font-bold text-slate-700">لا توجد ملفات مرفوعة بعد</h4>
        <p className="text-[11px] text-slate-500 mt-1">
          عند رفع مخرج ملف للمرحلة، سيتم أرشفة النسخة الأصلية والأخيرة هنا تلقائياً.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start gap-2.5 text-xs text-blue-900 leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">سياسة إدارة النسخ (FR-22، FR-22أ): </span>
          تحتفظ المنصة بنسختين كحد أقصى لكل مرحلة: <span className="font-semibold text-blue-800">«النسخة الأصلية»</span> (الإيداع الأول) و<span className="font-semibold text-blue-800">«النسخة الأخيرة»</span> (أحدث مراجعة). عند رفع نسخة جديدة إضافية، يتم تنظيف الملف القديم من التخزين السحابي عبر Queue في الخلفية.
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-xs">
        {versions.map((ver) => {
          const isOriginal = ver.kind === 'original' || ver.version_number === 1
          const isDownloading = downloadingId === ver.id

          return (
            <div key={ver.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isOriginal ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'
                }`}>
                  <FileText className="w-5 h-5" />
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900">{ver.original_filename}</span>
                    {isOriginal ? (
                      <Badge variant="info" className="px-2 py-0.5 text-[10px]">
                        النسخة الأصلية (v1)
                      </Badge>
                    ) : (
                      <Badge variant="success" className="px-2 py-0.5 text-[10px]">
                        <CheckCircle2 className="w-3 h-3 me-1 inline" />
                        النسخة الأخيرة (v2)
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 mt-1.5">
                    <span>{formatFileSize(ver.size_bytes)}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {formatDate(ver.created_at)}
                    </span>
                    {ver.createdBy && (
                      <>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-400" />
                          {ver.createdBy.name}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center sm:self-center">
                <button
                  type="button"
                  onClick={() => handleDownload(ver)}
                  disabled={isDownloading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                  title="تحميل الملف برابط موقّت (FR-21ب)"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isDownloading ? 'جارٍ الفتح...' : 'تحميل الملف'}</span>
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
