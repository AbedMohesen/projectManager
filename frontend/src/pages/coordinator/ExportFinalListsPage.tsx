import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  Search,
  Filter,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
  Layers,
  GraduationCap,
  Percent,
  FileSpreadsheet,
  FileText,
  Clock,
} from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { ExportButton } from '@/components/exports/ExportButton'
import { useFinalListsPreview, useExportActions } from '@/hooks/useExports'
import { useAcademicTerms, useDepartments } from '@/hooks/useAcademic'
import { useSupervisors } from '@/hooks/useSupervisors'
import type { ExportFilters, ExportFormat } from '@/types/exports'

export default function ExportFinalListsPage() {
  const [filters, setFilters] = useState<ExportFilters>({})
  const [searchQuery, setSearchQuery] = useState('')

  const { data: previewData, isLoading, isError, refetch } = useFinalListsPreview(filters)
  const { downloadFinalLists, isExportingExcel, isExportingPdf, exportError } = useExportActions()

  const { data: termsData } = useAcademicTerms()
  const { data: departmentsData } = useDepartments()
  const { data: supervisorsData } = useSupervisors()

  const terms = termsData || []
  const departments = departmentsData || []
  const supervisors = supervisorsData?.data || []

  const handleExport = async (format: ExportFormat) => {
    await downloadFinalLists(filters, format)
  }

  // Client-side search filtering
  const rawTeams = previewData?.teams || []
  const filteredTeams = rawTeams.filter((team) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      team.name.toLowerCase().includes(q) ||
      team.department_name.toLowerCase().includes(q) ||
      team.supervisor_name.toLowerCase().includes(q) ||
      team.leader_name.toLowerCase().includes(q) ||
      team.status_label.toLowerCase().includes(q)
    )
  })

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <AdminNav />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Navigation Breadcrumb & Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link to="/dashboard" className="hover:text-blue-700 transition-colors">
              لوحة التحكم
            </Link>
            <span>/</span>
            <Link to="/coordinator/reports" className="hover:text-blue-700 transition-colors">
              التقارير والإحصائيات
            </Link>
            <span>/</span>
            <span className="text-slate-800 font-semibold">تصدير القوائم النهائية المعتمدة</span>
          </div>

          <Link
            to="/coordinator/reports"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للتقارير والتحليلات</span>
          </Link>
        </div>

        {/* Page Header Banner */}
        <div className="bg-gradient-to-r from-[#1e40af] via-[#1e3a8a] to-[#0f172a] rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-medium text-blue-100 border border-white/10">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>المرحلة 1.2.5 • القوائم النهائية المعتمدة</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                تصدير القوائم النهائية وتسكين الفرق
              </h1>
              <p className="text-sm text-blue-100/90 max-w-2xl leading-relaxed">
                استخراج القوائم النهائية للفرق المقفلة والمعتمدة، بيانات توزيع الطلاب، وحصر الطاقات
                الاستيعابية للمشرفين بصيغة Excel متعدد الأوراق أو وثيقة PDF رسمية للجامعة.
              </p>
            </div>

            {/* Quick Export Actions */}
            <div className="shrink-0 flex items-center gap-3">
              <ExportButton
                onExport={handleExport}
                isExportingExcel={isExportingExcel}
                isExportingPdf={isExportingPdf}
                disabled={isLoading || rawTeams.length === 0}
                variant="buttons"
                size="md"
                excelLabel="تحميل Excel"
                pdfLabel="تحميل PDF رسمي"
              />
            </div>
          </div>
        </div>

        {/* Requirements Notification Card */}
        <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-4 sm:p-5 text-blue-900 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-blue-100 text-[#1e40af] shrink-0 mt-0.5 md:mt-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <div className="font-bold text-sm text-blue-950 flex items-center gap-2">
                <span>معايير الاعتماد الرسمية (Excel متعدد الأوراق + PDF رسمي)</span>
                <span className="px-2 py-0.5 rounded-md bg-blue-200/80 text-[11px] font-mono font-bold text-blue-900">
                  Acceptance Criteria
                </span>
              </div>
              <p className="text-blue-800/90 leading-relaxed">
                يحتوي مصنف Excel على 3 أوراق عمل مستقلة: (1) كشف الفرق المعتمدة والمقفلة، (2) كشف
                توزيع الطلاب على الفرق، (3) كشف طاقات المشرفين والحصص الشاغرة. والـ PDF يتضمن شعار
                الجامعة الرسمي وتوقيعات الاعتماد.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs font-semibold text-blue-700 bg-white/80 px-3 py-1.5 rounded-xl border border-blue-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>3 أوراق عمل + ترويسة رسمية</span>
          </div>
        </div>

        {/* Global Export Error Banner if Any */}
        {exportError && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-800 flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{exportError}</span>
          </div>
        )}

        {/* Filter Section */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
            <Filter className="w-4 h-4 text-[#1e40af]" />
            <span>تصفية ومعاينة القوائم النهائية</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Academic Term */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                الفصل الدراسي
              </label>
              <select
                value={filters.academic_term_id || ''}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    academic_term_id: e.target.value ? Number(e.target.value) : undefined,
                  }))
                }
                className="w-full text-xs rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition-colors py-2 px-3"
              >
                <option value="">كافة الفصول الدراسية</option>
                {terms.map((term: any) => (
                  <option key={term.id} value={term.id}>
                    {term.name} {term.is_active ? '(النشط)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Department */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                القسم الأكاديمي
              </label>
              <select
                value={filters.department_id || ''}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    department_id: e.target.value ? Number(e.target.value) : undefined,
                  }))
                }
                className="w-full text-xs rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition-colors py-2 px-3"
              >
                <option value="">كافة الأقسام</option>
                {departments.map((dept: any) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Supervisor */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                المشرف الأكاديمي
              </label>
              <select
                value={filters.supervisor_id || ''}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    supervisor_id: e.target.value ? Number(e.target.value) : undefined,
                  }))
                }
                className="w-full text-xs rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition-colors py-2 px-3"
              >
                <option value="">جميع المشرفين</option>
                {supervisors.map((sp: any) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.user?.name || `مشرف #${sp.id}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                حالة الفريق
              </label>
              <select
                value={filters.status || ''}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    status: e.target.value ? e.target.value : undefined,
                  }))
                }
                className="w-full text-xs rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition-colors py-2 px-3"
              >
                <option value="">كافة الحالات</option>
                <option value="locked">مكتمل ومقفل فقط (معتمد)</option>
                <option value="forming">قيد التشكيل</option>
                <option value="closed">مغلق</option>
              </select>
            </div>

            {/* Quick Text Filter */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                بحث سريع في المعاينة
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم الفريق، المشرف، أو القائد..."
                  className="w-full text-xs rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition-colors py-2 pe-3 ps-8"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Statistical Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Teams */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">إجمالي الفرق المسجلة</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#1e40af] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '...' : previewData?.totalTeams ?? 0}
              </span>
              <span className="text-xs text-slate-500">فريق</span>
            </div>
          </div>

          {/* Card 2: Locked Teams */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">الفرق المقفلة والمعتمدة</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Lock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '...' : previewData?.lockedTeamsCount ?? 0}
              </span>
              <span className="text-xs text-emerald-600 font-medium">معتمدة نهائياً</span>
            </div>
          </div>

          {/* Card 3: Total Students in Teams */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">الطلاب المسكنين في فرق</span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '...' : previewData?.totalStudentsCount ?? 0}
              </span>
              <span className="text-xs text-slate-500">طالب مسكن</span>
            </div>
          </div>

          {/* Card 4: Lock Completion Rate */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">نسبة اكتمال القفل والاعتماد</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Percent className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '...' : Number(previewData?.completionRate ?? 0).toFixed(1)}%
              </span>
              <span className="text-xs text-slate-500">من إجمالي الفرق</span>
            </div>
          </div>
        </div>

        {/* Preview Table Card */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                معاينة كشف الفرق المعتمدة للتصدير
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {previewData?.termName || 'الفصل الدراسي'} • {previewData?.departmentName || 'القسم'}{' '}
                • {filteredTeams.length} فريق معروض
              </p>
            </div>

            <ExportButton
              onExport={handleExport}
              isExportingExcel={isExportingExcel}
              isExportingPdf={isExportingPdf}
              disabled={isLoading || filteredTeams.length === 0}
              variant="dropdown"
              size="sm"
            />
          </div>

          {isLoading ? (
            <div className="p-12 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-2 border-blue-700 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-500">جاري تحميل معاينة القوائم النهائية...</p>
            </div>
          ) : isError ? (
            <div className="p-12 text-center space-y-3">
              <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">
                حدث خطأ أثناء تحميل بيانات المعاينة
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : filteredTeams.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">لا توجد فرق تطابق معايير التصفية</p>
              <p className="text-xs text-slate-400">
                تأكد من اختيار الفصل الدراسي الصحيح وإعدادات الحالة
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">اسم فريق المشروع</th>
                    <th className="py-3 px-4">القسم الأكاديمي</th>
                    <th className="py-3 px-4">المشرف الأكاديمي</th>
                    <th className="py-3 px-4">قائد الفريق</th>
                    <th className="py-3 px-4 text-center">عدد الأعضاء</th>
                    <th className="py-3 px-4 text-center">حالة القفل والاعتماد</th>
                    <th className="py-3 px-4 text-center">تاريخ القفل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredTeams.map((team) => (
                    <tr key={team.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                          <span>{team.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-600">
                        {team.department_name}
                      </td>
                      <td className="py-3 px-4 text-slate-700 font-medium">
                        {team.supervisor_name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {team.leader_name}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-slate-100 font-bold text-slate-700">
                          {team.members_count} طلاب
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {team.status === 'locked' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Lock className="w-3.5 h-3.5" />
                            <span>مكتمل ومقفل</span>
                          </span>
                        ) : team.status === 'closed' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            <span>مغلق</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3.5 h-3.5" />
                            <span>قيد التشكيل</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-500 font-mono text-[11px]">
                        {team.locked_at || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Table Footer with Info */}
          <div className="p-4 bg-slate-50/50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
            <span>
              يتضمن ملف Excel المُصدر كشوفات تفصيلية لتوزيع الطلاب وسعات المشرفين المتبقية.
            </span>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>3 أوراق عمل في Excel</span>
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                <FileText className="w-4 h-4 text-[#1e40af]" />
                <span>PDF رسمي A4</span>
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
