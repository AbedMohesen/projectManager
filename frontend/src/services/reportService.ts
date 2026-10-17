import { apiClient } from './apiClient'
import type {
  ActivityReport,
  DistributionReport,
  KpiSummary,
  PerformanceReport,
  ProgressReport,
  ReportFilters,
} from '@/types/reports'

export const reportService = {
  /**
   * Get high-level KPI summary for coordinator dashboard.
   */
  async getKpis(filters: ReportFilters = {}): Promise<{ data: KpiSummary }> {
    const response = await apiClient.get<{ data: KpiSummary }>('/v1/reports/kpis', {
      params: filters,
    })
    return response.data
  },

  /**
   * Get team stage progress reports.
   */
  async getProgressReports(filters: ReportFilters = {}): Promise<{ data: ProgressReport[] }> {
    const response = await apiClient.get<{ data: ProgressReport[] }>('/v1/reports/progress', {
      params: filters,
    })
    return response.data
  },

  /**
   * Get supervisor student distribution and capacity reports.
   */
  async getDistributionReports(
    filters: ReportFilters = {}
  ): Promise<{ data: DistributionReport[] }> {
    const response = await apiClient.get<{ data: DistributionReport[] }>(
      '/v1/reports/distribution',
      {
        params: filters,
      }
    )
    return response.data
  },

  /**
   * Get academic performance and evaluation grades reports.
   */
  async getPerformanceReports(
    filters: ReportFilters = {}
  ): Promise<{ data: PerformanceReport[] }> {
    const response = await apiClient.get<{ data: PerformanceReport[] }>(
      '/v1/reports/performance',
      {
        params: filters,
      }
    )
    return response.data
  },

  /**
   * Get collaboration and activity reports.
   */
  async getActivityReports(filters: ReportFilters = {}): Promise<{ data: ActivityReport[] }> {
    const response = await apiClient.get<{ data: ActivityReport[] }>('/v1/reports/activity', {
      params: filters,
    })
    return response.data
  },

  /**
   * Refresh Materialized Views on demand (FR-30ج, US-103).
   */
  async refreshReports(): Promise<{ message: string; refreshed_at: string }> {
    const response = await apiClient.post<{ message: string; refreshed_at: string }>(
      '/v1/reports/refresh'
    )
    return response.data
  },
}
