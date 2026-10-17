import { apiClient } from './apiClient'
import type {
  ExportFilters,
  ExportFormat,
  GradesPreviewData,
  FinalListsPreviewData,
} from '@/types/exports'

/**
 * Triggers a native browser file download from an Axios binary blob response.
 */
function triggerBlobDownload(blob: Blob, fallbackFilename: string, contentDisposition?: string) {
  let filename = fallbackFilename

  if (contentDisposition) {
    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
    if (filenameMatch && filenameMatch[1]) {
      filename = filenameMatch[1].replace(/['"]/g, '')
    }
  }

  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.style.display = 'none'
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  window.URL.revokeObjectURL(url)
  a.remove()
}

export const exportService = {
  /**
   * Preview grades data before export.
   */
  async getGradesPreview(filters: ExportFilters = {}): Promise<GradesPreviewData> {
    const response = await apiClient.get<{ data: GradesPreviewData }>(
      '/v1/exports/grades/preview',
      {
        params: filters,
      }
    )
    return response.data.data
  },

  /**
   * Download Grades Export as Multi-Sheet Excel or Official PDF.
   */
  async downloadGrades(filters: ExportFilters = {}, format: ExportFormat = 'excel'): Promise<void> {
    const response = await apiClient.get('/v1/exports/grades', {
      params: { ...filters, format },
      responseType: 'blob',
    })

    const ext = format === 'pdf' ? 'pdf' : 'xlsx'
    const fallbackFilename = `grades_report_${new Date().toISOString().slice(0, 10)}.${ext}`
    const mimeType =
      format === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

    const blob = new Blob([response.data], { type: mimeType })
    triggerBlobDownload(blob, fallbackFilename, response.headers['content-disposition'])
  },

  /**
   * Preview final lists data before export.
   */
  async getFinalListsPreview(filters: ExportFilters = {}): Promise<FinalListsPreviewData> {
    const response = await apiClient.get<{ data: FinalListsPreviewData }>(
      '/v1/exports/final-lists/preview',
      {
        params: filters,
      }
    )
    return response.data.data
  },

  /**
   * Download Final Lists Export as Multi-Sheet Excel or Official PDF.
   */
  async downloadFinalLists(
    filters: ExportFilters = {},
    format: ExportFormat = 'excel'
  ): Promise<void> {
    const response = await apiClient.get('/v1/exports/final-lists', {
      params: { ...filters, format },
      responseType: 'blob',
    })

    const ext = format === 'pdf' ? 'pdf' : 'xlsx'
    const fallbackFilename = `final_lists_${new Date().toISOString().slice(0, 10)}.${ext}`
    const mimeType =
      format === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

    const blob = new Blob([response.data], { type: mimeType })
    triggerBlobDownload(blob, fallbackFilename, response.headers['content-disposition'])
  },

  /**
   * Download Audit Logs Export (Admin only).
   */
  async downloadAudit(
    filters: Record<string, any> = {},
    format: ExportFormat = 'excel'
  ): Promise<void> {
    const response = await apiClient.get('/v1/exports/audit', {
      params: { ...filters, format },
      responseType: 'blob',
    })

    const ext = format === 'pdf' ? 'pdf' : 'xlsx'
    const fallbackFilename = `audit_logs_${new Date().toISOString().slice(0, 10)}.${ext}`
    const mimeType =
      format === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

    const blob = new Blob([response.data], { type: mimeType })
    triggerBlobDownload(blob, fallbackFilename, response.headers['content-disposition'])
  },
}
