import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  Users,
  Search,
  Filter,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  GraduationCap,
  Percent,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  FileText,
} from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { ExportButton } from '@/components/exports/ExportButton'
import { useGradesPreview, useExportActions } from '@/hooks/useExports'
import { useAcademicTerms, useDepartments } from '@/hooks/useAcademic'
import { useSupervisors } from '@/hooks/useSupervisors'
import type { ExportFilters, ExportFormat } from '@/types/exports'

export default function ExportGradesPage() {
  const [filters, setFilters] = useState<ExportFilters>({})
  const [searchQuery, setSearchQuery] = useState('')

  const { data: previewData, isLoading, isError, refetch } = useGradesPreview(filters)
  const { downloadGrades, isExportingExcel, isExportingPdf, exportError } = useExportActions()

  const { data: termsData } = useAcademicTerms()
  const { data: departmentsData } = useDepartments()
  const { data: supervisorsData } = useSupervisors()

  const terms = termsData || []
  const departments = departmentsData || []
  const supervisors = supervisorsData?.data || []

  const handleExport = async (format: ExportFormat) => {
    await downloadGrades(filters, format)
  }

  // Filter students based on client-side search query
  const rawStudents = previewData?.students || []
  const filteredStudents = rawStudents.filter((student) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      student.student_name.toLowerCase().includes(q) ||
      student.student_email.toLowerCase().includes(q) ||
      student.team_name.toLowerCase().includes(q) ||
      student.department_name.toLowerCase().includes(q) ||
      student.supervisor_name.toLowerCase().includes(q)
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
            <span className="text-slate-800 font-semibold">تصدير كشوف الدرجات الرسمية</span>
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
                <span>المرحلة 1.2.5 • التصدير المعتمد</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                تصدير كشوف الدرجات الرسمية
              </h1>
              <p className="text-sm text-blue-100/90 max-w-2xl leading-relaxed">
                استخراج الكشوفات الأكاديمية الرسمية للدرجات الرقمية المعتمدة بصيغة مصنف Excel متعدد
                الأوراق أو وثيقة PDF رسمية مجهزة بشعار الجامعة ومربعات التوقيع.
              </p>
            </div>

            {/* Quick Export Actions */}
            <div className="shrink-0 flex items-center gap-3">
              <ExportButton
                onExport={handleExport}
                isExportingExcel={isExportingExcel}
                isExportingPdf={isExportingPdf}
                disabled={isLoading || rawStudents.length === 0}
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
              <Award className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <div className="font-bold text-sm text-blue-950 flex items-center gap-2">
                <span>معايير الاعتماد الأكاديمي (الدرجات الرقمية فقط)</span>
                <span className="px-2 py-0.5 rounded-md bg-blue-200/80 text-[11px] font-mono font-bold text-blue-900">
                  Acceptance Criteria
                </span>
              </div>
              <p className="text-blue-800/90 leading-relaxed">
                يتم احتساب الدرجات الرقمية فقط استناداً إلى المراحل ذات التقييم العددي مع أوزانها
                النسبية المعتمدة. المراحل المستندة على اجتياز/رسوب تُفرد في تقارير منفصلة ولا تُخلط
                بالمعدلات التراكمية.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 text-xs font-semibold text-blue-700 bg-white/80 px-3 py-1.5 rounded-xl border border-blue-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Excel متعدد الأوراق + PDF رسمي</span>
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
            <span>تصفية ومعاينة بيانات التصدير</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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

            {/* Quick Text Filter */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                بحث في نتائج المعاينة
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث باسم الطالب، الفريق، أو البريد..."
                  className="w-full text-xs rounded-xl border-slate-200 bg-slate-50/50 focus:bg-white focus:border-blue-700 focus:ring-1 focus:ring-blue-700 transition-colors py-2 pe-3 ps-8"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Statistical Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Students */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">إجمالي الطلبة المقيدين</span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#1e40af] flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '...' : previewData?.totalStudents ?? 0}
              </span>
              <span className="text-xs text-slate-500">طالب/طالبة</span>
            </div>
          </div>

          {/* Card 2: Teams */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">فرق المشاريع المسجلة</span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '...' : previewData?.totalTeams ?? 0}
              </span>
              <span className="text-xs text-slate-500">فريق مشروع</span>
            </div>
          </div>

          {/* Card 3: Average Numeric Score */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">متوسط الدرجات الرقمية</span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '...' : Number(previewData?.avgScore ?? 0).toFixed(1)}
              </span>
              <span className="text-xs text-slate-500">من 100</span>
            </div>
          </div>

          {/* Card 4: Pass Rate */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">نسبة النجاح الأكاديمي</span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Percent className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900">
                {isLoading ? '...' : Number(previewData?.passRate ?? 0).toFixed(1)}%
              </span>
              <span className="text-xs text-emerald-600 font-medium">الحد الأدنى 50%</span>
            </div>
          </div>
        </div>

        {/* Preview Table Card */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">معاينة كشف الدرجات للطلاب</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {previewData?.termName || 'الفصل الدراسي'} • {previewData?.departmentName || 'القسم'}{' '}
                • {filteredStudents.length} طالب معروض
              </p>
            </div>

            <ExportButton
              onExport={handleExport}
              isExportingExcel={isExportingExcel}
              isExportingPdf={isExportingPdf}
              disabled={isLoading || filteredStudents.length === 0}
              variant="dropdown"
              size="sm"
            />
          </div>

          {isLoading ? (
            <div className="p-12 flex flex-col items-center justify-center gap-3">
              <div className="w-8 h-8 border-2 border-blue-700 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-500">جاري تحميل معاينة كشوف الدرجات الرقمية...</p>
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
          ) : filteredStudents.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <GraduationCap className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">لا توجد درجات مسجلة تطابق التصفية</p>
              <p className="text-xs text-slate-400">
                تأكد من اختيار الفصل الدراسي الصحيح ووجود تقييمات رقمية معتمدة
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50/80 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">الطالب</th>
                    <th className="py-3 px-4">القسم الأكاديمي</th>
                    <th className="py-3 px-4">فريق المشروع</th>
                    <th className="py-3 px-4">المشرف الأكاديمي</th>
                    <th className="py-3 px-4 text-center">الدرجة المرجحة (100)</th>
                    <th className="py-3 px-4 text-center">النتيجة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredStudents.map((student) => (
                    <tr key={`${student.student_id}-${student.team_id}`} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{student.student_name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {student.student_email}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-600">
                        {student.department_name}
                      </td>
                      <td className="py-3 px-4 font-medium text-blue-700">
                        {student.team_name}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {student.supervisor_name}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="font-bold text-sm text-slate-900 font-mono">
                          {Number(student.numeric_score).toFixed(1)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {student.is_passed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>ناجح</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>راسب</span>
                          </span>
                        )}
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
              يتم استخراج البيانات مباشرة وتضمين توقيعات رئيس القسم وعميد الكلية في ملف PDF.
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
