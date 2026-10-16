import { apiClient } from './apiClient'
import type { Team, TeamMember } from '@/types/team'
import type {
  IncompleteLockRequest,
  UnassignedSupervisorGroup,
  CoordinatorTeamFilters,
  TransferTeamPayload,
} from '@/types/coordinator'

export const coordinatorService = {
  /**
   * List all teams with optional filters
   */
  async getTeams(filters?: CoordinatorTeamFilters): Promise<Team[]> {
    const response = await apiClient.get<{ data: Team[] }>('/v1/coordinator/teams', {
      params: filters,
    })
    return response.data.data
  },

  /**
   * Exceptionally unlock a team (FR-17أ, US-017)
   */
  async unlockTeam(teamId: number, reason?: string): Promise<{ message: string; data: Team }> {
    const response = await apiClient.post<{ message: string; data: Team }>(
      `/v1/coordinator/teams/${teamId}/unlock`,
      { reason }
    )
    return response.data
  },

  /**
   * Bulk lock all eligible forming teams of a supervisor (FR-17ج, US-019)
   */
  async bulkLock(supervisorId: number): Promise<{ message: string; data: { locked_count: number } }> {
    const response = await apiClient.post<{ message: string; data: { locked_count: number } }>(
      '/v1/coordinator/teams/bulk-lock',
      { supervisor_id: supervisorId }
    )
    return response.data
  },

  /**
   * Transfer a team to another supervisor (FR-17, US-018)
   */
  async transferTeam(teamId: number, payload: TransferTeamPayload): Promise<{ message: string; data: Team }> {
    const response = await apiClient.post<{ message: string; data: Team }>(
      `/v1/coordinator/teams/${teamId}/transfer`,
      payload
    )
    return response.data
  },

  /**
   * Manually assign an unassigned student to a forming team (FR-15, US-014)
   */
  async assignStudent(teamId: number, studentId: number): Promise<{ message: string; data: TeamMember }> {
    const response = await apiClient.post<{ message: string; data: TeamMember }>(
      `/v1/coordinator/teams/${teamId}/assign-student`,
      { student_id: studentId }
    )
    return response.data
  },

  /**
   * Get all incomplete lock requests (FR-16أ, US-012, US-013)
   */
  async getIncompleteLocks(status?: string): Promise<IncompleteLockRequest[]> {
    const response = await apiClient.get<{ data: IncompleteLockRequest[] }>('/v1/coordinator/incomplete-locks', {
      params: status ? { status } : undefined,
    })
    return response.data.data
  },

  /**
   * Approve an incomplete lock request (FR-16أ, US-013, BR-11)
   */
  async approveIncompleteLock(requestId: number, notes?: string): Promise<{ message: string; data: Team }> {
    const response = await apiClient.post<{ message: string; data: Team }>(
      `/v1/coordinator/incomplete-locks/${requestId}/approve`,
      { notes }
    )
    return response.data
  },

  /**
   * Reject an incomplete lock request (US-013, US-067, BR-11)
   */
  async rejectIncompleteLock(
    requestId: number,
    notes?: string
  ): Promise<{ message: string; data: IncompleteLockRequest }> {
    const response = await apiClient.post<{ message: string; data: IncompleteLockRequest }>(
      `/v1/coordinator/incomplete-locks/${requestId}/reject`,
      { notes }
    )
    return response.data
  },

  /**
   * Get unassigned students grouped by supervisor (FR-15, US-015, US-016, BR-11)
   */
  async getUnassignedStudents(termId?: number): Promise<UnassignedSupervisorGroup[]> {
    const response = await apiClient.get<{ data: UnassignedSupervisorGroup[] }>(
      '/v1/coordinator/unassigned-students',
      { params: termId ? { term_id: termId } : undefined }
    )
    return response.data.data
  },

  /**
   * Supervisor requests incomplete lock for their team (FR-16أ, US-012)
   */
  async requestIncompleteLock(teamId: number, reason?: string): Promise<{ message: string; data: IncompleteLockRequest }> {
    const response = await apiClient.post<{ message: string; data: IncompleteLockRequest }>(
      `/v1/teams/${teamId}/request-incomplete-lock`,
      { reason }
    )
    return response.data
  },
}
