import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  TrendingUp,
  Users,
  Award,
  Activity,
  Sparkles,
  FileText,
  FileSpreadsheet,
} from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { FilterBar } from '@/components/reports/FilterBar'
import { ReportChart } from '@/components/reports/ReportChart'
import {
  useProgressReports,
  useDistributionReports,
  usePerformanceReports,
  useActivityReports,
  useRefreshReportsMutation,
} from '@/hooks/useReports'
import type { ReportFilters } from '@/types/reports'

type ReportTab = 'progress' | 'distribution' | 'performance' | 'activity'

export default function ReportsPage() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<ReportTab>('progress')
  const [filters, setFilters] = useState<ReportFilters>({})
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null)

  const { data: progressData, isLoading: isLoadingProgress } = useProgressReports(filters)
  const { data: distributionData, isLoading: isLoadingDistribution } = useDistributionReports(filters)
  const { data: performanceData, isLoading: isLoadingPerformance } = usePerformanceReports(filters)
  const { data: activityData, isLoading: isLoadingActivity } = useActivityReports(filters)
  const refreshMutation = useRefreshReportsMutation()

  const progressList = progressData?.data || []
  const distributionList = distributionData?.data || []
  const performanceList = performanceData?.data || []
  const activityList = activityData?.data || []

  const handleRefresh = async () => {
    const res = await refreshMutation.mutateAsync()
    setRefreshedAt(res.refreshed_at)
  }

  // Chart Items for Visual Analytics
  const progressChartItems = progressList.slice(0, 6).map((team) => ({
    label: team.team_name,
    value: team.evaluated_stages,
    total: team.total_stages || 1,
    percentage: team.completion_rate,
    sublabel: `${team.evaluated_stages}/${team.total_stages} مراحل`,
  }))

  const distChartItems = distributionList.slice(0, 6).map((sp) => ({
    label: sp.supervisor_name,
    value: sp.registered_students_count,
    total: sp.capacity || 1,
    percentage: sp.capacity_utilization,
    sublabel: `${sp.registered_students_count}/${sp.capacity} مسجل`,
  }))

  const perfChartItems = performanceList.slice(0, 6).map((perf) => ({
    label: perf.team_name,
    value: Number(perf.average_score),
    total: 100,
    percentage: Number(perf.average_score),
    sublabel: `${perf.average_score} / 100`,
  }))

  const activityChartItems = activityList.slice(0, 6).map((act) => ({
    label: act.team_name,
    value: act.total_meetings,
    total: Math.max(...activityList.map((a) => a.total_meetings), 1),
    sublabel: `${act.minutes_count} محاضر موثقة`,
  }))

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
          <Link to="/coordinator/dashboard" className="hover:text-blue-700 transition-colors">
            {t('nav.dashboard', 'لوحة التحكم')}
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-semibold">
            {t('reports.pageTitle', 'التقارير والإحصائيات الأكاديمية (FR-30)')}
          </span>
        </div>

        {/* Page Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4" />
                <span>{t('reports.badge', 'التقارير المادية المجمعة (FR-30ج / ADR-018)')}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {t('reports.mainHeader', 'منظومة التقارير والتحليلات الأكاديمية')}
              </h1>
              <p className="text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
                {t(
                  'reports.mainSubtitle',
                  'استعلامات تحليلية مباشرة من الجداول المادية عالية الأداء للتقدم، التوزيع، الأداء والنشاط.'
                )}
              </p>
            </div>

            {/* Export Shortcuts (Phase 1.2.5) */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/coordinator/exports/grades"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>كشوف الدرجات (Excel/PDF)</span>
              </Link>

              <Link
                to="/coordinator/exports/final-lists"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs"
              >
                <FileText className="w-4 h-4 text-[#1e40af]" />
                <span>القوائم والتسكين (Excel/PDF)</span>
              </Link>
            </div>
          </div>
        </div>

        {/* FilterBar (FR-30أ, FR-30ج) */}
        <FilterBar
          filters={filters}
          onFilterChange={setFilters}
          onReset={() => setFilters({})}
          onRefresh={handleRefresh}
          isRefreshing={refreshMutation.isPending}
          refreshedAt={refreshedAt}
          showStatusFilter={activeTab === 'progress'}
        />

        {/* Tabs Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-1.5 shadow-xs flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('progress')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'progress'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>{t('reports.tabProgress', 'التقدم والإنجاز')}</span>
            <span className="ms-1 px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
              {progressList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('distribution')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'distribution'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{t('reports.tabDistribution', 'التوزيع والسعة')}</span>
            <span className="ms-1 px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
              {distributionList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('performance')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'performance'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>{t('reports.tabPerformance', 'الأداء الأكاديمي والدرجات')}</span>
            <span className="ms-1 px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
              {performanceList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'activity'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>{t('reports.tabActivity', 'النشاط والمحاضر')}</span>
            <span className="ms-1 px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
              {activityList.length}
            </span>
          </button>
        </div>

        {/* Tab 1: Progress Reports (mv_progress_reports) */}
        {activeTab === 'progress' && (
          <div className="space-y-6">
            <ReportChart
              title={t('reports.progressChartTitle', 'نسب إنجاز الفرق الأكاديمية للمراحل')}
              subtitle={t('reports.progressChartSubtitle', 'المراحل المقيمة بنجاح ونسب الإتمام المحققة')}
              items={progressChartItems}
              type="horizontal-bars"
              emptyMessage={t('reports.noTeamsFound', 'لم يتم العثور على سجلات تطابق البحث')}
            />

            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {t('reports.progressTableTitle', 'جدول متابعة نسب إنجاز الفرق الأكاديمية (mv_progress_reports)')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('reports.progressTableSubtitle', 'المراحل المقيمة، نسبة الإتمام الإجمالية، والتسليمات المتأخرة')}
                  </p>
                </div>
              </div>

              {isLoadingProgress ? (
                <div className="p-8 text-center text-slate-400 animate-pulse text-sm">
                  {t('common.loading', 'جاري تحميل التقرير...')}
                </div>
              ) : progressList.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold">{t('reports.noTeamsFound', 'لم يتم العثور على سجلات تطابق البحث')}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                      <tr>
                        <th className="px-5 py-3 text-start">{t('teams.name', 'اسم الفريق')}</th>
                        <th className="px-5 py-3 text-start">{t('teams.leader', 'قائد الفريق')}</th>
                        <th className="px-5 py-3 text-start">{t('teams.supervisor', 'المشرف')}</th>
                        <th className="px-5 py-3 text-start">{t('academic.department', 'القسم')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.stagesCount', 'إجمالي المراحل')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.evaluatedCount', 'المراحل المقيمة')}</th>
                        <th className="px-5 py-3 text-start">{t('reports.completionRate', 'نسبة الإنجاز')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.lateCount', 'المتأخرات')}</th>
                        <th className="px-5 py-3 text-end">{t('common.status', 'الحالة')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {progressList.map((row) => (
                        <tr key={row.team_id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-5 py-3.5 font-bold text-slate-900">{row.team_name}</td>
                          <td className="px-5 py-3.5 text-slate-700">{row.leader_name || '-'}</td>
                          <td className="px-5 py-3.5 text-slate-700">{row.supervisor_name}</td>
                          <td className="px-5 py-3.5 text-slate-600">{row.department_name || '-'}</td>
                          <td className="px-5 py-3.5 text-center font-mono font-bold text-slate-800">{row.total_stages}</td>
                          <td className="px-5 py-3.5 text-center font-mono text-emerald-700 font-bold">{row.evaluated_stages}</td>
                          <td className="px-5 py-3.5">
                            <div className="w-28 space-y-1">
                              <span className="font-bold text-slate-800 text-[11px] font-mono">{row.completion_rate}%</span>
                              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-blue-600 rounded-full"
                                  style={{ width: `${row.completion_rate}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-center font-mono">
                            {row.late_submissions_count > 0 ? (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                {row.late_submissions_count} متأخر
                              </span>
                            ) : (
                              <span className="text-slate-400">0</span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-end">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                                row.team_status === 'locked'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              {row.team_status === 'locked' ? 'مقفل' : 'قيد التشكيل'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Distribution Reports (mv_distribution_reports) */}
        {activeTab === 'distribution' && (
          <div className="space-y-6">
            <ReportChart
              title={t('reports.supervisorCapacities', 'استيعاب وسعات المشرفين الأكاديميين')}
              subtitle={t('reports.supervisorCapacitiesDesc', 'نسبة الطلاب المسجلين مقارنة بالطاقة الاستيعابية المعتمدة')}
              items={distChartItems}
              type="horizontal-bars"
              emptyMessage={t('reports.noSupervisorsFound', 'لم يتم العثور على مشرفين')}
            />

            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {t('reports.distTableTitle', 'تقرير توزيع الطلاب وسعات المشرفين (mv_distribution_reports)')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('reports.distTableSubtitle', 'متابعة السعات المحددة، الطلاب المسجلين، وقوائم الانتظار والفرق (US-083)')}
                  </p>
                </div>
              </div>

              {isLoadingDistribution ? (
                <div className="p-8 text-center text-slate-400 animate-pulse text-sm">
                  {t('common.loading', 'جاري تحميل التقرير...')}
                </div>
              ) : distributionList.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold">{t('reports.noSupervisorsFound', 'لم يتم العثور على مشرفين')}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                      <tr>
                        <th className="px-5 py-3 text-start">{t('teams.supervisor', 'المشرف الأكاديمي')}</th>
                        <th className="px-5 py-3 text-start">{t('academic.department', 'القسم')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.capacity', 'السعة المعتمدة')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.registeredStudents', 'المسجلون')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.waitlistCount', 'قائمة الانتظار')}</th>
                        <th className="px-5 py-3 text-start">{t('reports.utilizationRate', 'نسبة الإشغال')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.teamsCount', 'الفرق (مقفل / تشكيل)')}</th>
                        <th className="px-5 py-3 text-end">{t('common.status', 'الحالة')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {distributionList.map((row) => (
                        <tr key={`${row.supervisor_id}-${row.academic_term_id}`} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-5 py-3.5 font-bold text-slate-900">
                            <div>{row.supervisor_name}</div>
                            <div className="text-[11px] text-slate-400 font-mono">{row.supervisor_email}</div>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">{row.department_name || '-'}</td>
                          <td className="px-5 py-3.5 text-center font-mono font-bold text-slate-800">{row.capacity}</td>
                          <td className="px-5 py-3.5 text-center font-mono font-bold text-blue-700">{row.registered_students_count}</td>
                          <td className="px-5 py-3.5 text-center font-mono text-amber-700 font-bold">{row.waitlist_count}</td>
                          <td className="px-5 py-3.5">
                            <div className="w-28 space-y-1">
                              <span className="font-bold text-slate-800 text-[11px] font-mono">{row.capacity_utilization}%</span>
                              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    row.capacity_utilization >= 100
                                      ? 'bg-rose-600'
                                      : row.capacity_utilization >= 70
                                      ? 'bg-emerald-600'
                                      : 'bg-blue-600'
                                  }`}
                                  style={{ width: `${Math.min(100, row.capacity_utilization)}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-center font-mono text-slate-700">
                            <span className="font-bold text-emerald-700">{row.locked_teams_count}</span>
                            <span className="text-slate-400"> / </span>
                            <span className="font-bold text-amber-600">{row.forming_teams_count}</span>
                          </td>
                          <td className="px-5 py-3.5 text-end">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                                row.is_accepting_registrations
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {row.is_accepting_registrations ? 'يستقبل' : 'مكتمل/متوقف'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Academic Performance Reports (mv_performance_reports) */}
        {activeTab === 'performance' && (
          <div className="space-y-6">
            <ReportChart
              title={t('reports.perfChartTitle', 'متوسط درجات الفرق الأكاديمية (0-100)')}
              subtitle={t('reports.perfChartSubtitle', 'المعدلات المستخلصة من تقييمات المشرفين المعتمدة')}
              items={perfChartItems}
              type="columns"
              emptyMessage={t('reports.noEvaluationsFound', 'لا توجد تقييمات معتمدة مسجلة حالياً')}
            />

            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {t('reports.perfTableTitle', 'تقرير التقييمات والأداء الأكاديمي (mv_performance_reports)')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('reports.perfTableSubtitle', 'معدلات الدرجات الرقمية (0-100) ونتائج تقييم المراحل المعتمدة (FR-25, FR-31ج)')}
                  </p>
                </div>
              </div>

              {isLoadingPerformance ? (
                <div className="p-8 text-center text-slate-400 animate-pulse text-sm">
                  {t('common.loading', 'جاري تحميل التقرير...')}
                </div>
              ) : performanceList.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <Award className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold">{t('reports.noEvaluationsFound', 'لا توجد تقييمات معتمدة مسجلة حالياً')}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                      <tr>
                        <th className="px-5 py-3 text-start">{t('teams.name', 'اسم الفريق')}</th>
                        <th className="px-5 py-3 text-start">{t('teams.supervisor', 'المشرف الأكاديمي')}</th>
                        <th className="px-5 py-3 text-start">{t('academic.department', 'القسم')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.evalCount', 'التقييمات المعتمدة')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.numericCount', 'المراحل الرقمية')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.avgScore', 'متوسط الدرجة')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.scoreRange', 'النطاق (أدنى - أعلى)')}</th>
                        <th className="px-5 py-3 text-end">{t('reports.passFail', 'اجتياز / إخفاق')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {performanceList.map((row) => (
                        <tr key={row.team_id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-5 py-3.5 font-bold text-slate-900">{row.team_name}</td>
                          <td className="px-5 py-3.5 text-slate-700">{row.supervisor_name}</td>
                          <td className="px-5 py-3.5 text-slate-600">{row.department_name || '-'}</td>
                          <td className="px-5 py-3.5 text-center font-mono font-bold text-slate-800">{row.evaluations_count}</td>
                          <td className="px-5 py-3.5 text-center font-mono text-slate-600">{row.numeric_evaluations_count}</td>
                          <td className="px-5 py-3.5 text-center font-mono">
                            <span className="font-extrabold text-blue-700 text-sm">{row.average_score}</span>
                            <span className="text-slate-400 text-[10px]"> / 100</span>
                          </td>
                          <td className="px-5 py-3.5 text-center font-mono text-slate-600">
                            {row.min_score} - {row.max_score}
                          </td>
                          <td className="px-5 py-3.5 text-end font-mono">
                            <span className="font-bold text-emerald-700">{row.passed_count} اجتياز</span>
                            {row.failed_count > 0 && (
                              <span className="text-rose-600 font-bold ms-2">{row.failed_count} إخفاق</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 4: Activity & Meetings Reports (mv_activity_reports) */}
        {activeTab === 'activity' && (
          <div className="space-y-6">
            <ReportChart
              title={t('reports.activityChartTitle', 'الاجتماعات والمحاضر الموثقة للفرق')}
              subtitle={t('reports.activityChartSubtitle', 'مؤشرات التفاعل واللقاءات المنعقدة مع المشرف الأكاديمي')}
              items={activityChartItems}
              type="horizontal-bars"
              emptyMessage={t('reports.noActivityFound', 'لا توجد سجلات نشاط للفرق المحددة')}
            />

            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {t('reports.activityTableTitle', 'تقرير النشاط والتواصل والاجتماعات (mv_activity_reports)')}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t('reports.activityTableSubtitle', 'متابعة الاجتماعات المنعقدة، المحاضر الموثقة (FR-29)، الرسائل، وطلبات التعديل')}
                  </p>
                </div>
              </div>

              {isLoadingActivity ? (
                <div className="p-8 text-center text-slate-400 animate-pulse text-sm">
                  {t('common.loading', 'جاري تحميل التقرير...')}
                </div>
              ) : activityList.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <Activity className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold">{t('reports.noActivityFound', 'لا توجد سجلات نشاط للفرق المحددة')}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase">
                      <tr>
                        <th className="px-5 py-3 text-start">{t('teams.name', 'اسم الفريق')}</th>
                        <th className="px-5 py-3 text-start">{t('teams.supervisor', 'المشرف الأكاديمي')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.meetingsCount', 'إجمالي الاجتماعات')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.completedMeetings', 'المنعقدة')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.minutesCount', 'المحاضر الموثقة')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.supervisorNotes', 'ملاحظات المشرف')}</th>
                        <th className="px-5 py-3 text-center">{t('reports.messagesCount', 'رسائل المحادثة')}</th>
                        <th className="px-5 py-3 text-end">{t('reports.revisionRequests', 'طلبات التعديل (FR-23)')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activityList.map((row) => (
                        <tr key={row.team_id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="px-5 py-3.5 font-bold text-slate-900">{row.team_name}</td>
                          <td className="px-5 py-3.5 text-slate-700">{row.supervisor_name}</td>
                          <td className="px-5 py-3.5 text-center font-mono font-bold text-slate-800">{row.total_meetings}</td>
                          <td className="px-5 py-3.5 text-center font-mono text-emerald-700 font-bold">{row.completed_meetings}</td>
                          <td className="px-5 py-3.5 text-center font-mono font-bold text-blue-700">
                            {row.minutes_count}
                          </td>
                          <td className="px-5 py-3.5 text-center font-mono text-purple-700 font-bold">
                            {row.supervisor_notes_count}
                          </td>
                          <td className="px-5 py-3.5 text-center font-mono text-slate-600">{row.messages_count}</td>
                          <td className="px-5 py-3.5 text-end font-mono">
                            <span className="font-bold text-slate-800">{row.revision_requests_count}</span>
                            {row.open_revision_requests > 0 && (
                              <span className="ms-2 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                {row.open_revision_requests} معلق
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
