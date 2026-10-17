import { useTranslation } from 'react-i18next'
import { Search, RotateCcw, Filter, RefreshCw, Calendar, FolderTree, Users } from 'lucide-react'
import { useAcademicTerms, useDepartments } from '@/hooks/useAcademic'
import { useSupervisors } from '@/hooks/useSupervisors'
import type { ReportFilters } from '@/types/reports'

export interface FilterBarProps {
  filters: ReportFilters
  onFilterChange: (filters: ReportFilters) => void
  onReset: () => void
  onRefresh?: () => void
  isRefreshing?: boolean
  refreshedAt?: string | null
  showStatusFilter?: boolean
}

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onFilterChange,
  onReset,
  onRefresh,
  isRefreshing = false,
  refreshedAt,
  showStatusFilter = false,
}) => {
  const { t } = useTranslation()

  const { data: termsData } = useAcademicTerms()
  const { data: departmentsData } = useDepartments()
  const { data: supervisorsData } = useSupervisors()

  const terms = termsData || []
  const departments = departmentsData || []
  const supervisors = supervisorsData?.data || []

  const handleChange = (key: keyof ReportFilters, value: any) => {
    onFilterChange({
      ...filters,
      [key]: value === '' ? undefined : value,
    })
  }

  const hasActiveFilters = Boolean(
    filters.academic_term_id ||
      filters.department_id ||
      filters.supervisor_id ||
      filters.team_status ||
      filters.search
  )

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
      {/* Top row: Bar Header & Refresh button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
          <Filter className="w-4 h-4 text-blue-700" />
          <span>{t('reports.filterTitle', 'أدوات الفلترة والتحليل')}</span>
          {hasActiveFilters && (
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
              {t('reports.activeFilters', 'مرشحات نشطة')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {refreshedAt && (
            <span className="text-[11px] text-slate-400 font-mono hidden md:inline">
              {t('reports.lastRefreshed', 'آخر تحديث للبيانات المجمعة')}:{' '}
              {new Date(refreshedAt).toLocaleTimeString('ar-EG')}
            </span>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold disabled:opacity-50 transition-colors shadow-2xs"
              title={t('reports.refreshTooltip', 'تحديث الجداول المادية المجمعة (FR-30ج)')}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-700' : ''}`} />
              <span>{isRefreshing ? t('common.loading', 'جاري التحديث...') : t('reports.refreshViews', 'تحديث البيانات المجمعة')}</span>
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('common.reset', 'إعادة ضبط')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => handleChange('search', e.target.value)}
            placeholder={t('reports.searchPlaceholder', 'بحث باسم الفريق أو المشرف...')}
            className="w-full ps-9 pe-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent placeholder:text-slate-400 bg-white"
          />
        </div>

        {/* Academic Term Filter */}
        <div className="relative">
          <Calendar className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <select
            value={filters.academic_term_id || ''}
            onChange={(e) => handleChange('academic_term_id', e.target.value ? Number(e.target.value) : '')}
            className="w-full ps-9 pe-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent bg-white text-slate-800"
          >
            <option value="">{t('reports.allTerms', 'جميع الفصول الدراسية')}</option>
            {terms.map((term: any) => (
              <option key={term.id} value={term.id}>
                {term.name} {term.is_active ? `(${t('common.active', 'الحالي')})` : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Department Filter */}
        <div className="relative">
          <FolderTree className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <select
            value={filters.department_id || ''}
            onChange={(e) => handleChange('department_id', e.target.value ? Number(e.target.value) : '')}
            className="w-full ps-9 pe-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent bg-white text-slate-800"
          >
            <option value="">{t('reports.allDepartments', 'جميع الأقسام الأكاديمية')}</option>
            {departments.map((dept: any) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        {/* Supervisor Filter */}
        <div className="relative">
          <Users className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <select
            value={filters.supervisor_id || ''}
            onChange={(e) => handleChange('supervisor_id', e.target.value ? Number(e.target.value) : '')}
            className="w-full ps-9 pe-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent bg-white text-slate-800"
          >
            <option value="">{t('reports.allSupervisors', 'جميع المشرفين')}</option>
            {supervisors.map((sp: any) => (
              <option key={sp.id} value={sp.id}>
                {sp.user?.name || sp.name || `مشرف #${sp.id}`}
              </option>
            ))}
          </select>
        </div>

        {/* Team Status (Optional) */}
        {showStatusFilter && (
          <div className="sm:col-span-2 lg:col-span-1">
            <select
              value={filters.team_status || ''}
              onChange={(e) => handleChange('team_status', e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent bg-white text-slate-800"
            >
              <option value="">{t('reports.allStatuses', 'جميع حالات الفرق')}</option>
              <option value="forming">{t('teams.status.forming', 'قيد التشكيل')}</option>
              <option value="locked">{t('teams.status.locked', 'مكتمل ومقفل')}</option>
              <option value="archived">{t('teams.status.archived', 'مؤرشف')}</option>
            </select>
          </div>
        )}
      </div>
    </div>
  )
}
