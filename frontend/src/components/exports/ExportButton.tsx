import React, { useState, useRef, useEffect } from 'react'
import {
  FileSpreadsheet,
  FileText,
  Download,
  ChevronDown,
  Loader2,
} from 'lucide-react'
import type { ExportFormat } from '@/types/exports'

export interface ExportButtonProps {
  onExport: (format: ExportFormat) => void | Promise<void>
  isExportingExcel?: boolean
  isExportingPdf?: boolean
  disabled?: boolean
  variant?: 'split' | 'dropdown' | 'buttons'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  excelLabel?: string
  pdfLabel?: string
}

export const ExportButton: React.FC<ExportButtonProps> = ({
  onExport,
  isExportingExcel = false,
  isExportingPdf = false,
  disabled = false,
  variant = 'dropdown',
  size = 'md',
  className = '',
  excelLabel = 'تصدير كشف Excel',
  pdfLabel = 'تصدير وثيقة PDF رسمية',
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const isExportingAny = isExportingExcel || isExportingPdf

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs rounded-xl gap-1.5',
    md: 'px-4 py-2.5 text-sm rounded-xl gap-2',
    lg: 'px-5 py-3 text-base rounded-2xl gap-2.5',
  }

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  }

  // Dual Buttons variant: renders both buttons side by side
  if (variant === 'buttons') {
    return (
      <div className={`inline-flex items-center gap-2.5 ${className}`}>
        {/* Excel Button */}
        <button
          type="button"
          onClick={() => onExport('excel')}
          disabled={disabled || isExportingAny}
          className={`inline-flex items-center font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none active:scale-98 ${sizeClasses[size]}`}
          title="تصدير مصنف Excel متعدد الأوراق"
        >
          {isExportingExcel ? (
            <Loader2 className={`${iconSizes[size]} animate-spin`} />
          ) : (
            <FileSpreadsheet className={iconSizes[size]} />
          )}
          <span>{isExportingExcel ? 'جاري إنشاء Excel...' : excelLabel}</span>
          <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] bg-emerald-700/60 rounded-md font-mono">
            .xlsx
          </span>
        </button>

        {/* PDF Button */}
        <button
          type="button"
          onClick={() => onExport('pdf')}
          disabled={disabled || isExportingAny}
          className={`inline-flex items-center font-medium bg-[#1e40af] hover:bg-[#1e3a8a] text-white shadow-xs hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none active:scale-98 ${sizeClasses[size]}`}
          title="تصدير تقرير PDF رسمي معتمد بشعار الجامعة والتوقيعات"
        >
          {isExportingPdf ? (
            <Loader2 className={`${iconSizes[size]} animate-spin`} />
          ) : (
            <FileText className={iconSizes[size]} />
          )}
          <span>{isExportingPdf ? 'جاري إنشاء PDF...' : pdfLabel}</span>
          <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] bg-blue-900/60 rounded-md font-mono">
            .pdf
          </span>
        </button>
      </div>
    )
  }

  // Dropdown or Split variant
  return (
    <div className={`relative inline-block text-right ${className}`} ref={menuRef}>
      {variant === 'split' ? (
        <div className="inline-flex rounded-xl shadow-xs overflow-hidden border border-blue-900/20">
          <button
            type="button"
            onClick={() => onExport('excel')}
            disabled={disabled || isExportingAny}
            className={`inline-flex items-center font-medium bg-[#1e40af] hover:bg-[#1e3a8a] text-white transition-all duration-150 disabled:opacity-50 ${sizeClasses[size]} border-e border-blue-700`}
          >
            {isExportingExcel ? (
              <Loader2 className={`${iconSizes[size]} animate-spin`} />
            ) : (
              <FileSpreadsheet className={iconSizes[size]} />
            )}
            <span>{isExportingExcel ? 'جاري التصدير...' : excelLabel}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsOpen((prev) => !prev)}
            disabled={disabled || isExportingAny}
            aria-label="خيارات التصدير"
            className="inline-flex items-center justify-center px-2.5 bg-[#1e40af] hover:bg-[#1e3a8a] text-white transition-colors disabled:opacity-50"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          disabled={disabled || isExportingAny}
          className={`inline-flex items-center font-medium bg-[#1e40af] hover:bg-[#1e3a8a] text-white shadow-xs hover:shadow-md transition-all duration-200 disabled:opacity-50 disabled:pointer-events-none active:scale-98 ${sizeClasses[size]}`}
        >
          {isExportingAny ? (
            <Loader2 className={`${iconSizes[size]} animate-spin`} />
          ) : (
            <Download className={iconSizes[size]} />
          )}
          <span>{isExportingAny ? 'جاري تجهيز الملف...' : 'تصدير البيانات'}</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ms-0.5 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      )}

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200/80 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="px-3 py-2 border-b border-slate-100 mb-1">
            <p className="text-xs font-bold text-slate-800">خيارات التصدير الرسمية</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              اختر صيغة الملف المراد استخراجه وتحميله
            </p>
          </div>

          {/* Option 1: Excel */}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              onExport('excel')
            }}
            disabled={disabled || isExportingExcel}
            className="w-full text-right flex items-start gap-3 p-2.5 rounded-xl hover:bg-emerald-50 text-slate-700 hover:text-emerald-900 transition-colors group"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              {isExportingExcel ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-5 h-5" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-slate-800 group-hover:text-emerald-950">
                  {excelLabel}
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded-md">
                  .xlsx
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                مصنف بأوراق عمل منفصلة وإحصائيات مفصلة
              </p>
            </div>
          </button>

          {/* Option 2: PDF */}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false)
              onExport('pdf')
            }}
            disabled={disabled || isExportingPdf}
            className="w-full text-right flex items-start gap-3 p-2.5 rounded-xl hover:bg-blue-50 text-slate-700 hover:text-blue-900 transition-colors group mt-1"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              {isExportingPdf ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-slate-800 group-hover:text-blue-950">
                  {pdfLabel}
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded-md">
                  .pdf
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                وثيقة رسمية معتمدة مع شعار الجامعة والاعتمادات
              </p>
            </div>
          </button>
        </div>
      )}
    </div>
  )
}
