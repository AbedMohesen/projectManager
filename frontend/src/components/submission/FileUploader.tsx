import { useState, useRef, type ChangeEvent, type DragEvent } from 'react'
import { UploadCloud, File, X, AlertTriangle, CheckCircle2 } from 'lucide-react'

interface FileUploaderProps {
  onFileSelect: (file: File | null) => void
  selectedFile: File | null
  disabled?: boolean
}

const FORBIDDEN_EXTENSIONS = ['exe', 'bat', 'sh', 'js', 'php', 'py', 'cmd', 'ps1', 'vbs', 'msi', 'com', 'pif', 'scr']
const ALLOWED_EXTENSIONS = ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'zip', 'rar', 'mp4', 'mov', 'png', 'jpg', 'jpeg']

export function FileUploader({ onFileSelect, selectedFile, disabled = false }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const validateFile = (file: File): boolean => {
    setErrorMsg(null)
    const ext = file.name.split('.').pop()?.toLowerCase() || ''

    if (FORBIDDEN_EXTENSIONS.includes(ext)) {
      setErrorMsg(`الملف ذو الامتداد (.${ext}) محظور تماماً لأسباب أمنية (FR-21د).`)
      return false
    }

    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setErrorMsg(`امتداد الملف (.${ext}) غير مسموح به. الأنواع المسموحة: PDF، Word، Excel، PPT، ZIP، RAR، MP4، صور (FR-21ج).`)
      return false
    }

    // Size checks
    if (['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'png', 'jpg', 'jpeg'].includes(ext) && file.size > 50 * 1024 * 1024) {
      setErrorMsg('الحد الأقصى للمستندات والصور هو 50 ميجابايت (FR-21).')
      return false
    }

    if (['zip', 'rar'].includes(ext) && file.size > 500 * 1024 * 1024) {
      setErrorMsg('الحد الأقصى للملفات المضغوطة هو 500 ميجابايت (FR-21).')
      return false
    }

    if (['mp4', 'mov'].includes(ext) && file.size > 1024 * 1024 * 1024) {
      setErrorMsg('الحد الأقصى للفيديو هو 1 جيجابايت (FR-21).')
      return false
    }

    return true
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (validateFile(file)) {
        onFileSelect(file)
      } else {
        onFileSelect(null)
      }
    }
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (!disabled) setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    if (disabled) return

    const file = e.dataTransfer.files?.[0]
    if (file) {
      if (validateFile(file)) {
        onFileSelect(file)
      } else {
        onFileSelect(null)
      }
    }
  }

  const removeFile = () => {
    onFileSelect(null)
    setErrorMsg(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileChange}
        disabled={disabled}
        className="hidden"
        accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.rar,.mp4,.mov,.png,.jpg,.jpeg"
      />

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!selectedFile ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !disabled && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
            disabled
              ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
              : isDragging
              ? 'border-blue-600 bg-blue-50/50 shadow-sm'
              : 'border-slate-200 hover:border-blue-400 bg-slate-50/60 hover:bg-slate-50'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-white shadow-xs border border-slate-200 text-blue-700 flex items-center justify-center mx-auto mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <p className="text-xs font-bold text-slate-800">
            اضغط لاختيار ملف التسليم أو اسحبه وأفلته هنا
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            الأنواع المسموحة: PDF، Word، Excel، PPT، ZIP، RAR، MP4، صور (حتى 50MB للمستندات / 500MB للمضغوطة)
          </p>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
              <File className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 truncate max-w-xs sm:max-w-md">
                {selectedFile.name}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                <span>{formatFileSize(selectedFile.size)}</span>
                <span>•</span>
                <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  جاهز للرفع
                </span>
              </div>
            </div>
          </div>

          {!disabled && (
            <button
              type="button"
              onClick={removeFile}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              title="إزالة الملف"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
