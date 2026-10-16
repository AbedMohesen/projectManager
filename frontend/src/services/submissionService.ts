import { apiClient } from './apiClient'
import type { Submission, SubmissionVersion, SubmitPayload } from '@/types/submission'

export const submissionService = {
  /**
   * Get submission for a stage.
   */
  async getStageSubmission(stageId: number): Promise<Submission | null> {
    const response = await apiClient.get<{ data: Submission | null }>(`/v1/stages/${stageId}/submissions`)
    return response.data.data
  },

  /**
   * Submit deliverable with optional file, text_content, external_url (FR-19, FR-20, FR-22).
   */
  async submitDeliverable(stageId: number, payload: SubmitPayload): Promise<Submission> {
    const formData = new FormData()

    if (payload.file) {
      formData.append('file', payload.file)
    }
    if (payload.text_content !== undefined) {
      formData.append('text_content', payload.text_content)
    }
    if (payload.external_url !== undefined) {
      formData.append('external_url', payload.external_url)
    }

    const response = await apiClient.post<{ message: string; data: Submission }>(
      `/v1/stages/${stageId}/submissions`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data.data
  },

  /**
   * Get all versions of a submission (FR-23أ).
   */
  async getSubmissionVersions(submissionId: number, withTrashed = false): Promise<SubmissionVersion[]> {
    const response = await apiClient.get<{ data: SubmissionVersion[] }>(
      `/v1/submissions/${submissionId}/versions`,
      {
        params: { with_trashed: withTrashed ? 1 : 0 },
      }
    )
    return response.data.data
  },

  /**
   * Get download access details or signed URL for a version (FR-21ب).
   */
  async getDownloadAccess(versionId: number): Promise<{
    version: SubmissionVersion
    download_url: string | null
    original_filename: string
  }> {
    const response = await apiClient.get<{
      data: {
        version: SubmissionVersion
        download_url: string | null
        original_filename: string
      }
    }>(`/v1/submission-versions/${versionId}/download?json=1`)
    return response.data.data
  },

  /**
   * Supervisor requests revision with mandatory notes (FR-23, US-024).
   */
  async requestRevision(submissionId: number, payload: { notes: string }) {
    const response = await apiClient.post<{ message: string; data: any }>(
      `/v1/submissions/${submissionId}/revisions`,
      payload
    )
    return response.data.data
  },

  /**
   * Get all revision requests for a submission (FR-23أ).
   */
  async getRevisionRequests(submissionId: number) {
    const response = await apiClient.get<{ data: any[] }>(
      `/v1/submissions/${submissionId}/revisions`
    )
    return response.data.data
  },

  /**
   * Cancel an open revision request.
   */
  async cancelRevisionRequest(requestId: number, reason?: string) {
    const response = await apiClient.post<{ message: string; data: any }>(
      `/v1/submission-revisions/${requestId}/cancel`,
      { reason }
    )
    return response.data.data
  },
}
