import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Users,
  GraduationCap,
  CalendarDays,
  AlertTriangle,
  TrendingUp,
  Sparkles,
  BarChart3,
  FileText,
  ChevronLeft,
} from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { KpiCard } from '@/components/reports/KpiCard'
import { FilterBar } from '@/components/reports/FilterBar'
import { ReportChart } from '@/components/reports/ReportChart'
import {
  useReportKpis,
  useProgressReports,
  useDistributionReports,
  useRefreshReportsMutation,
} from '@/hooks/useReports'
import type { ReportFilters } from '@/types/reports'

export default function CoordinatorDashboardPage() {
  const { t } = useTranslation()
  const [filters, setFilters] = useState<ReportFilters>({})
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null)

  const { data: kpiData, isLoading: isLoadingKpis } = useReportKpis(filters)
  const { data: progressData, isLoading: isLoadingProgress } = useProgressReports(filters)
  const { data: distributionData } = useDistributionReports(filters)
  const refreshMutation = useRefreshReportsMutation()

  const kpis = kpiData?.data
  const progressList = progressData?.data || []
  const distributionList = distributionData?.data || []

  const handleRefresh = async () => {
    const res = await refreshMutation.mutateAsync()
    setRefreshedAt(res.refreshed_at)
  }

  // Calculate charts data
  const statusItems = [
    {
      label: t('teams.status.locked', 'فرق مكتملة ومقفلة'),
      value: kpis?.locked_teams ?? 0,
      total: kpis?.total_teams || 1,
      percentage: kpis?.total_teams ? Math.round(((kpis.locked_teams ?? 0) / kpis.total_teams) * 100) : 0,
      color: 'bg-emerald-600',
    },
    {
      label: t('teams.status.forming', 'فرق قيد التشكيل'),
      value: kpis?.forming_teams ?? 0,
      total: kpis?.total_teams || 1,
      percentage: kpis?.total_teams ? Math.round(((kpis.forming_teams ?? 0) / kpis.total_teams) * 100) : 0,
      color: 'bg-amber-500',
    },
  ]

  const topSupervisorsChart = distributionList.slice(0, 5).map((sp) => ({
    label: sp.supervisor_name,
    value: sp.registered_students_count,
    total: sp.capacity,
    percentage: sp.capacity_utilization,
    sublabel: `${sp.registered_students_count} / ${sp.capacity} طالب`,
  }))

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Welcome & Role Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4" />
                <span>{t('coordinator.dashboardBadge', 'مركز القيادة والتحليل الأكاديمي (FR-30)')}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                {t('coordinator.dashboardTitle', 'لوحة تحكم منسق مشاريع التخرج')}
              </h1>
              <p className="text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
                {t(
                  'coordinator.dashboardSubtitle',
                  'متابعة شاملة لسير دورة مشاريع التخرج، توزيع السعات، نسب الإنجاز المرحلي، والبيانات المجمعة في الوقت الفعلي.'
                )}
              </p>
            </div>

            {/* Quick Action Shortcuts */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/coordinator/reports"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors shadow-xs"
              >
                <BarChart3 className="w-4 h-4" />
                <span>{t('coordinator.viewReportsBtn', 'التقارير التفصيلية')}</span>
              </Link>
              <Link
                to="/coordinator/teams"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs"
              >
                <Users className="w-4 h-4" />
                <span>{t('coordinator.manageTeamsBtn', 'إدارة الفرق')}</span>
              </Link>
              <Link
                to="/coordinator/unassigned"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition-colors"
              >
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>{t('coordinator.unassignedBtn', 'الطلاب المعلقون (BR-11)')}</span>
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
          showStatusFilter
        />

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title={t('reports.kpi.totalTeams', 'إجمالي الفرق')}
            value={kpis?.total_teams ?? 0}
            subtitle={`${kpis?.locked_teams ?? 0} مقفل / ${kpis?.forming_teams ?? 0} قيد التشكيل`}
            icon={Users}
            color="blue"
            loading={isLoadingKpis}
          />

          <KpiCard
            title={t('reports.kpi.registeredStudents', 'الطلاب المسجلون')}
            value={kpis?.total_registered_students ?? 0}
            subtitle={
              kpis?.total_waitlist
                ? `${kpis.total_waitlist} طالب على قوائم الانتظار`
                : `${kpis?.total_students_in_teams ?? 0} طالب انضم لفرق`
            }
            icon={GraduationCap}
            color="emerald"
            badge={`${kpis?.capacity_utilization_rate ?? 0}% سعة`}
            progress={kpis?.capacity_utilization_rate ?? 0}
            loading={isLoadingKpis}
          />

          <KpiCard
            title={t('reports.kpi.completionRate', 'متوسط الإنجاز المرحلي')}
            value={`${kpis?.average_completion_rate ?? 0}%`}
            subtitle={
              kpis?.late_submissions_count
                ? `${kpis.late_submissions_count} تسليمات متأخرة`
                : 'انتظام كامل في مواعيد التسليم'
            }
            icon={TrendingUp}
            color={
              (kpis?.average_completion_rate ?? 0) >= 70
                ? 'emerald'
                : (kpis?.average_completion_rate ?? 0) >= 40
                ? 'amber'
                : 'blue'
            }
            progress={kpis?.average_completion_rate ?? 0}
            loading={isLoadingKpis}
          />

          <KpiCard
            title={t('reports.kpi.academicCollaboration', 'النشاط والمحاضر')}
            value={kpis?.total_meetings ?? 0}
            subtitle={`${kpis?.total_minutes ?? 0} محضر موثق / ${kpis?.total_messages ?? 0} رسالة`}
            icon={CalendarDays}
            color="indigo"
            loading={isLoadingKpis}
          />
        </div>

        {/* Visual Charts & Breakdowns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6">
            <ReportChart
              title={t('reports.teamStatusDistribution', 'توزيع الفرق حسب حالة القفل الأكاديمي')}
              subtitle={t('reports.teamStatusDesc', 'نسبة الفرق المقفلة رسمياً مقابل الفرق قيد التشكيل')}
              items={statusItems}
              type="horizontal-bars"
            />
          </div>

          <div className="lg:col-span-6">
            <ReportChart
              title={t('reports.supervisorCapacities', 'استيعاب وسعات المشرفين الأكاديميين')}
              subtitle={t('reports.supervisorCapacitiesDesc', 'نسبة الطلاب المسجلين مقارنة بالطاقة الاستيعابية المعتمدة')}
              items={topSupervisorsChart}
              type="horizontal-bars"
              emptyMessage={t('reports.noSupervisorsData', 'لا توجد بيانات مشرفين للفصل المحدد')}
            />
          </div>
        </div>

        {/* Priority Monitoring Table: Team Progress Highlights */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {t('coordinator.progressOverviewTitle', 'نظرة عامة على تقدم الفرق الأكاديمية (FR-30)')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('coordinator.progressOverviewSubtitle', 'بيانات مجمعة فورياً من الجداول المادية mv_progress_reports')}
              </p>
            </div>

            <Link
              to="/coordinator/reports"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 transition-colors"
            >
              <span>{t('coordinator.viewFullReport', 'عرض التقرير المفصل')}</span>
              <ChevronLeft className="w-4 h-4" />
            </Link>
          </div>

          {isLoadingProgress ? (
            <div className="p-8 text-center text-slate-400 animate-pulse text-sm">
              {t('common.loading', 'جاري تحميل مؤشرات التقدم...')}
            </div>
          ) : progressList.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold">{t('reports.noTeamsFound', 'لم يتم العثور على فرق تطابق معايير البحث')}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3 text-start">{t('teams.name', 'اسم الفريق')}</th>
                    <th className="px-5 py-3 text-start">{t('teams.supervisor', 'المشرف الأكاديمي')}</th>
                    <th className="px-5 py-3 text-center">{t('teams.members', 'الأعضاء')}</th>
                    <th className="px-5 py-3 text-center">{t('reports.stagesProgress', 'المراحل (مقيّم / إجمالي)')}</th>
                    <th className="px-5 py-3 text-start">{t('reports.completionRate', 'نسبة الإنجاز')}</th>
                    <th className="px-5 py-3 text-center">{t('reports.lateCount', 'المتأخرات')}</th>
                    <th className="px-5 py-3 text-end">{t('common.status', 'الحالة')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {progressList.slice(0, 8).map((team) => (
                    <tr key={team.team_id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {team.team_name}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {team.supervisor_name}
                      </td>
                      <td className="px-5 py-3.5 text-center font-mono text-slate-600">
                        {team.members_count}
                      </td>
                      <td className="px-5 py-3.5 text-center font-mono text-slate-700">
                        <span className="font-bold text-emerald-700">{team.evaluated_stages}</span>
                        <span className="text-slate-400"> / {team.total_stages}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="w-32 space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono">
                            <span className="font-bold text-slate-800">{team.completion_rate}%</span>
                          </div>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-blue-600 rounded-full"
                              style={{ width: `${team.completion_rate}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-center font-mono">
                        {team.late_submissions_count > 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            {team.late_submissions_count} متأخر
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-end">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                            team.team_status === 'locked'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {team.team_status === 'locked'
                            ? t('teams.status.locked', 'مقفل')
                            : t('teams.status.forming', 'قيد التشكيل')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
