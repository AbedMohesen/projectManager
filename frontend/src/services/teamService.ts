import { apiClient } from './apiClient'
import type { CreateTeamPayload, Team, TeamInvitation, TeamMember } from '@/types/team'
import type { User } from '@/types/auth'

export const teamService = {
  /**
   * Get active team of the authenticated student
   */
  async getMyTeam(): Promise<Team | null> {
    const response = await apiClient.get<{ data: Team | null }>('/v1/teams/my')
    return response.data.data
  },

  /**
   * Create a new team and become leader (FR-11, US-006)
   */
  async createTeam(payload: CreateTeamPayload): Promise<Team> {
    const response = await apiClient.post<{ message: string; data: Team }>('/v1/teams', payload)
    return response.data.data
  },

  /**
   * Get team details by ID
   */
  async getTeam(id: number): Promise<Team> {
    const response = await apiClient.get<{ data: Team }>(`/v1/teams/${id}`)
    return response.data.data
  },

  /**
   * Get students available to be invited to this team
   */
  async getAvailableStudents(teamId: number): Promise<User[]> {
    const response = await apiClient.get<{ data: User[] }>(`/v1/teams/${teamId}/available-students`)
    return response.data.data
  },

  /**
   * Send an invitation from leader to a student (FR-12, US-007)
   */
  async sendInvitation(teamId: number, invitedStudentId: number): Promise<TeamInvitation> {
    const response = await apiClient.post<{ message: string; data: TeamInvitation }>(
      `/v1/teams/${teamId}/invitations`,
      { invited_student_id: invitedStudentId }
    )
    return response.data.data
  },

  /**
   * Remove a member from the team (by leader)
   */
  async removeMember(teamId: number, studentId: number): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/v1/teams/${teamId}/members/${studentId}`)
    return response.data
  },

  /**
   * Leave team voluntarily (by member)
   */
  async leaveTeam(teamId: number): Promise<{ message: string }> {
    const response = await apiClient.post<{ message: string }>(`/v1/teams/${teamId}/leave`)
    return response.data
  },

  /**
   * Get invitations received by the authenticated student
   */
  async getMyInvitations(): Promise<TeamInvitation[]> {
    const response = await apiClient.get<{ data: TeamInvitation[] }>('/v1/invitations/my')
    return response.data.data
  },

  /**
   * Accept an invitation (FR-13, US-008)
   */
  async acceptInvitation(invitationId: number): Promise<TeamMember> {
    const response = await apiClient.post<{ message: string; data: TeamMember }>(
      `/v1/invitations/${invitationId}/accept`
    )
    return response.data.data
  },

  /**
   * Reject an invitation (FR-13, US-009)
   */
  async rejectInvitation(invitationId: number): Promise<TeamInvitation> {
    const response = await apiClient.post<{ message: string; data: TeamInvitation }>(
      `/v1/invitations/${invitationId}/reject`
    )
    return response.data.data
  },

  /**
   * Cancel an invitation (by leader)
   */
  async cancelInvitation(invitationId: number): Promise<TeamInvitation> {
    const response = await apiClient.delete<{ message: string; data: TeamInvitation }>(
      `/v1/invitations/${invitationId}`
    )
    return response.data.data
  },
}
