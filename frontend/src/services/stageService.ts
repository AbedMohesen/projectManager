import { apiClient } from './apiClient'
import type {
  StageTemplate,
  Stage,
  StageDeadlineExtension,
  CreateStageTemplatePayload,
  UpdateStageTemplatePayload,
  UpdateStagePayload,
  ExtendDeadlinePayload,
} from '@/types/stage'

export const stageService = {
  /**
   * List all stage templates with optional filters (FR-18)
   */
  async getTemplates(filters?: {
    faculty_id?: number
    department_id?: number
    academic_term_id?: number
    is_active?: boolean
    search?: string
  }): Promise<StageTemplate[]> {
    const response = await apiClient.get<{ data: StageTemplate[] }>('/v1/stage-templates', {
      params: filters,
    })
    return response.data.data
  },

  /**
   * View a single template
   */
  async getTemplate(id: number): Promise<StageTemplate> {
    const response = await apiClient.get<{ data: StageTemplate }>(`/v1/stage-templates/${id}`)
    return response.data.data
  },

  /**
   * Coordinator creates a new stage template (FR-18)
   */
  async createTemplate(
    payload: CreateStageTemplatePayload
  ): Promise<{ message: string; data: StageTemplate }> {
    const response = await apiClient.post<{ message: string; data: StageTemplate }>(
      '/v1/stage-templates',
      payload
    )
    return response.data
  },

  /**
   * Coordinator updates a stage template
   */
  async updateTemplate(
    id: number,
    payload: UpdateStageTemplatePayload
  ): Promise<{ message: string; data: StageTemplate }> {
    const response = await apiClient.put<{ message: string; data: StageTemplate }>(
      `/v1/stage-templates/${id}`,
      payload
    )
    return response.data
  },

  /**
   * Coordinator deletes a stage template
   */
  async deleteTemplate(id: number): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/v1/stage-templates/${id}`)
    return response.data
  },

  /**
   * Apply template to a team
   */
  async applyTemplateToTeam(
    templateId: number,
    teamId: number
  ): Promise<{ message: string; data: Stage[] }> {
    const response = await apiClient.post<{ message: string; data: Stage[] }>(
      `/v1/stage-templates/${templateId}/apply-to-team`,
      { team_id: teamId }
    )
    return response.data
  },

  /**
   * Get operational stages for a team
   */
  async getTeamStages(teamId: number): Promise<Stage[]> {
    const response = await apiClient.get<{ data: Stage[] }>(`/v1/teams/${teamId}/stages`)
    return response.data.data
  },

  /**
   * Get single stage
   */
  async getStage(id: number): Promise<Stage> {
    const response = await apiClient.get<{ data: Stage }>(`/v1/stages/${id}`)
    return response.data.data
  },

  /**
   * Supervisor or Coordinator updates an operational stage (FR-18, FR-18أ, FR-18ب, US-055, US-093)
   */
  async updateStage(
    stageId: number,
    payload: UpdateStagePayload
  ): Promise<{ message: string; data: Stage }> {
    const response = await apiClient.put<{ message: string; data: Stage }>(
      `/v1/stages/${stageId}`,
      payload
    )
    return response.data
  },

  /**
   * Lock a stage when complete
   */
  async lockStage(stageId: number): Promise<{ message: string; data: Stage }> {
    const response = await apiClient.post<{ message: string; data: Stage }>(`/v1/stages/${stageId}/lock`)
    return response.data
  },

  /**
   * Coordinator officially extends deadline (FR-20أ, US-056)
   */
  async extendDeadline(
    stageId: number,
    payload: ExtendDeadlinePayload
  ): Promise<{ message: string; data: StageDeadlineExtension }> {
    const response = await apiClient.post<{ message: string; data: StageDeadlineExtension }>(
      `/v1/stages/${stageId}/extensions`,
      payload
    )
    return response.data
  },

  /**
   * Get extension history of a stage
   */
  async getExtensions(stageId: number): Promise<StageDeadlineExtension[]> {
    const response = await apiClient.get<{ data: StageDeadlineExtension[] }>(
      `/v1/stages/${stageId}/extensions`
    )
    return response.data.data
  },
}
