import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { exportService } from '@/services/exportService'
import type { ExportFilters, ExportFormat } from '@/types/exports'

export const exportKeys = {
  all: ['exports'] as const,
  gradesPreview: (filters: ExportFilters) =>
    [...exportKeys.all, 'gradesPreview', filters] as const,
  finalListsPreview: (filters: ExportFilters) =>
    [...exportKeys.all, 'finalListsPreview', filters] as const,
}

export function useGradesPreview(filters: ExportFilters = {}) {
  return useQuery({
    queryKey: exportKeys.gradesPreview(filters),
    queryFn: () => exportService.getGradesPreview(filters),
    staleTime: 1000 * 60 * 2, // 2 minutes
  })
}

export function useFinalListsPreview(filters: ExportFilters = {}) {
  return useQuery({
    queryKey: exportKeys.finalListsPreview(filters),
    queryFn: () => exportService.getFinalListsPreview(filters),
    staleTime: 1000 * 60 * 2, // 2 minutes
  })
}

export function useExportActions() {
  const [isExportingExcel, setIsExportingExcel] = useState(false)
  const [isExportingPdf, setIsExportingPdf] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const downloadGrades = async (filters: ExportFilters = {}, format: ExportFormat = 'excel') => {
    setExportError(null)
    if (format === 'excel') setIsExportingExcel(true)
    else setIsExportingPdf(true)

    try {
      await exportService.downloadGrades(filters, format)
    } catch (err: any) {
      setExportError(err?.message || 'فشل في تصدير كشف الدرجات')
      throw err
    } finally {
      if (format === 'excel') setIsExportingExcel(false)
      else setIsExportingPdf(false)
    }
  }

  const downloadFinalLists = async (
    filters: ExportFilters = {},
    format: ExportFormat = 'excel'
  ) => {
    setExportError(null)
    if (format === 'excel') setIsExportingExcel(true)
    else setIsExportingPdf(true)

    try {
      await exportService.downloadFinalLists(filters, format)
    } catch (err: any) {
      setExportError(err?.message || 'فشل في تصدير القوائم النهائية')
      throw err
    } finally {
      if (format === 'excel') setIsExportingExcel(false)
      else setIsExportingPdf(false)
    }
  }

  const downloadAudit = async (filters: Record<string, any> = {}, format: ExportFormat = 'excel') => {
    setExportError(null)
    if (format === 'excel') setIsExportingExcel(true)
    else setIsExportingPdf(true)

    try {
      await exportService.downloadAudit(filters, format)
    } catch (err: any) {
      setExportError(err?.message || 'فشل في تصدير سجل التدقيق')
      throw err
    } finally {
      if (format === 'excel') setIsExportingExcel(false)
      else setIsExportingPdf(false)
    }
  }

  return {
    isExportingExcel,
    isExportingPdf,
    isExporting: isExportingExcel || isExportingPdf,
    exportError,
    downloadGrades,
    downloadFinalLists,
    downloadAudit,
  }
}
