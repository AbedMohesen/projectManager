import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { reportService } from '@/services/reportService'
import type { ReportFilters } from '@/types/reports'

export const reportKeys = {
  all: ['reports'] as const,
  kpis: (filters: ReportFilters) => [...reportKeys.all, 'kpis', filters] as const,
  progress: (filters: ReportFilters) => [...reportKeys.all, 'progress', filters] as const,
  distribution: (filters: ReportFilters) => [...reportKeys.all, 'distribution', filters] as const,
  performance: (filters: ReportFilters) => [...reportKeys.all, 'performance', filters] as const,
  activity: (filters: ReportFilters) => [...reportKeys.all, 'activity', filters] as const,
}

export function useReportKpis(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: reportKeys.kpis(filters),
    queryFn: () => reportService.getKpis(filters),
    staleTime: 1000 * 60 * 5, // 5 minutes cache
  })
}

export function useProgressReports(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: reportKeys.progress(filters),
    queryFn: () => reportService.getProgressReports(filters),
    staleTime: 1000 * 60 * 5,
  })
}

export function useDistributionReports(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: reportKeys.distribution(filters),
    queryFn: () => reportService.getDistributionReports(filters),
    staleTime: 1000 * 60 * 5,
  })
}

export function usePerformanceReports(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: reportKeys.performance(filters),
    queryFn: () => reportService.getPerformanceReports(filters),
    staleTime: 1000 * 60 * 5,
  })
}

export function useActivityReports(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: reportKeys.activity(filters),
    queryFn: () => reportService.getActivityReports(filters),
    staleTime: 1000 * 60 * 5,
  })
}

export function useRefreshReportsMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => reportService.refreshReports(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportKeys.all })
    },
  })
}
