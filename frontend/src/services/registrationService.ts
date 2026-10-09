import { apiClient } from './apiClient'
import type {
  RegisterPayload,
  SupervisorRegistration,
  Waitlist,
} from '@/types/registration'
import type { SupervisorProfile } from '@/types/supervisor'

export const registrationService = {
  /**
   * Register the authenticated student with a supervisor.
   */
  async register(payload: RegisterPayload): Promise<SupervisorRegistration> {
    const response = await apiClient.post<{ message: string; data: SupervisorRegistration }>(
      '/v1/registrations',
      payload
    )
    return response.data.data
  },

  /**
   * Cancel the student's active registration.
   */
  async cancel(): Promise<SupervisorRegistration> {
    const response = await apiClient.delete<{ message: string; data: SupervisorRegistration }>(
      '/v1/registrations'
    )
    return response.data.data
  },

  /**
   * Get current active registration for authenticated student.
   */
  async getMyRegistration(): Promise<SupervisorRegistration | null> {
    const response = await apiClient.get<{ data: SupervisorRegistration | null }>(
      '/v1/registrations/my'
    )
    return response.data.data
  },

  /**
   * Get alternative supervisors when a supervisor's capacity is full.
   */
  async getAlternatives(supervisorId: number): Promise<SupervisorProfile[]> {
    const response = await apiClient.get<{ data: SupervisorProfile[] }>(
      '/v1/registrations/alternatives',
      {
        params: { supervisor_id: supervisorId },
      }
    )
    return response.data.data
  },

  /**
   * Join a supervisor's waitlist.
   */
  async joinWaitlist(supervisorId: number, reason?: string): Promise<Waitlist> {
    const response = await apiClient.post<{ message: string; data: Waitlist }>(
      '/v1/waitlists',
      { supervisor_id: supervisorId, reason }
    )
    return response.data.data
  },

  /**
   * Get active waitlist entry for authenticated student.
   */
  async getMyWaitlist(): Promise<Waitlist | null> {
    const response = await apiClient.get<{ data: Waitlist | null }>('/v1/waitlists/my')
    return response.data.data
  },
}
