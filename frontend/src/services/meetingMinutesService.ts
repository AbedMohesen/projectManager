import { apiClient } from './apiClient'
import type {
  AddSupervisorNotePayload,
  CreateMinutesPayload,
  MeetingMinutes,
  UpdateMinutesPayload,
} from '@/types/meetingMinutes'

export const meetingMinutesService = {
  /**
   * Fetch meeting minutes associated with a meeting ID.
   */
  async getMinutesByMeeting(meetingId: number): Promise<{ data: MeetingMinutes | null }> {
    const response = await apiClient.get<{ data: MeetingMinutes | null }>(
      `/v1/meetings/${meetingId}/minutes`
    )
    return response.data
  },

  /**
   * Fetch specific meeting minutes by its ID.
   */
  async getMinutes(minuteId: number): Promise<{ data: MeetingMinutes }> {
    const response = await apiClient.get<{ data: MeetingMinutes }>(
      `/v1/meeting-minutes/${minuteId}`
    )
    return response.data
  },

  /**
   * Team leader writes meeting minutes (FR-29, FR-29c).
   */
  async createMinutes(
    meetingId: number,
    payload: CreateMinutesPayload
  ): Promise<{ data: MeetingMinutes }> {
    const response = await apiClient.post<{ data: MeetingMinutes }>(
      `/v1/meetings/${meetingId}/minutes`,
      payload
    )
    return response.data
  },

  /**
   * Author edits minutes (FR-29b).
   */
  async updateMinutes(
    minuteId: number,
    payload: UpdateMinutesPayload
  ): Promise<{ data: MeetingMinutes }> {
    const response = await apiClient.put<{ data: MeetingMinutes }>(
      `/v1/meeting-minutes/${minuteId}`,
      payload
    )
    return response.data
  },

  /**
   * Supervisor adds academic note to minutes (FR-29a, US-036).
   */
  async addSupervisorNote(
    minuteId: number,
    payload: AddSupervisorNotePayload
  ): Promise<{ data: MeetingMinutes }> {
    const response = await apiClient.post<{ data: MeetingMinutes }>(
      `/v1/meeting-minutes/${minuteId}/supervisor-note`,
      payload
    )
    return response.data
  },
}
