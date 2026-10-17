import { apiClient } from './apiClient'
import type {
  CreateMeetingPayload,
  Meeting,
  MeetingListParams,
  MeetingListResponse,
  UpdateMeetingPayload,
} from '@/types/meeting'

export const meetingService = {
  /**
   * Fetch meetings accessible to the current user with optional filters.
   */
  async getMeetings(params?: MeetingListParams): Promise<MeetingListResponse> {
    const response = await apiClient.get<MeetingListResponse>('/v1/meetings', {
      params,
    })
    return response.data
  },

  /**
   * Fetch single meeting details by ID.
   */
  async getMeeting(id: number): Promise<{ data: Meeting }> {
    const response = await apiClient.get<{ data: Meeting }>(`/v1/meetings/${id}`)
    return response.data
  },

  /**
   * Schedule a new meeting for a team (Supervisor only, FR-28).
   */
  async createMeeting(payload: CreateMeetingPayload): Promise<{ data: Meeting }> {
    const response = await apiClient.post<{ data: Meeting }>('/v1/meetings', payload)
    return response.data
  },

  /**
   * Update date/time, title, or URL of an existing meeting (Supervisor only, FR-28b).
   */
  async updateMeeting(id: number, payload: UpdateMeetingPayload): Promise<{ data: Meeting }> {
    const response = await apiClient.put<{ data: Meeting }>(`/v1/meetings/${id}`, payload)
    return response.data
  },

  /**
   * Cancel a scheduled meeting (Supervisor only, FR-28b).
   */
  async cancelMeeting(id: number): Promise<{ data: Meeting }> {
    const response = await apiClient.post<{ data: Meeting }>(`/v1/meetings/${id}/cancel`)
    return response.data
  },
}
