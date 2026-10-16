import { apiClient } from './apiClient'
import type { Evaluation, SaveEvaluationPayload } from '@/types/evaluation'

export const evaluationService = {
  /**
   * Get evaluation for a stage (returns null if un-evaluated or draft for students).
   */
  async getStageEvaluation(stageId: number): Promise<Evaluation | null> {
    const response = await apiClient.get<{ data: Evaluation | null }>(`/v1/stages/${stageId}/evaluation`)
    return response.data.data
  },

  /**
   * Save draft or approved evaluation by supervisor (FR-24, FR-25).
   */
  async saveStageEvaluation(stageId: number, payload: SaveEvaluationPayload): Promise<Evaluation> {
    const response = await apiClient.post<{ message: string; data: Evaluation }>(
      `/v1/stages/${stageId}/evaluation`,
      payload
    )
    return response.data.data
  },

  /**
   * Approve draft evaluation and publish to team (FR-26).
   */
  async approveEvaluation(evaluationId: number): Promise<Evaluation> {
    const response = await apiClient.post<{ message: string; data: Evaluation }>(
      `/v1/evaluations/${evaluationId}/approve`
    )
    return response.data.data
  },

  /**
   * Get all evaluations for a team.
   */
  async getTeamEvaluations(teamId: number): Promise<Evaluation[]> {
    const response = await apiClient.get<{ data: Evaluation[] }>(`/v1/teams/${teamId}/evaluations`)
    return response.data.data
  },
}
