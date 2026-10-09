import { apiClient } from './apiClient'
import type {
  SupervisorCapacityHistory,
  SupervisorFilters,
  SupervisorProfile,
  Tag,
  UpdateCapacityPayload,
  UpdateSupervisorProfilePayload,
} from '@/types/supervisor'

export interface PaginatedResponse<T> {
  data: T[]
  meta?: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export const supervisorService = {
  /**
   * Fetch list of supervisor profiles with optional filters and pagination.
   */
  async getSupervisors(filters?: SupervisorFilters): Promise<PaginatedResponse<SupervisorProfile>> {
    const response = await apiClient.get<PaginatedResponse<SupervisorProfile>>('/v1/supervisors', {
      params: filters,
    })
    return response.data
  },

  /**
   * Fetch a single supervisor profile by ID.
   */
  async getSupervisor(id: number): Promise<SupervisorProfile> {
    const response = await apiClient.get<{ data: SupervisorProfile }>(`/v1/supervisors/${id}`)
    return response.data.data
  },

  /**
   * Update supervisor profile (bio, acceptance status, tags).
   */
  async updateSupervisorProfile(
    id: number,
    payload: UpdateSupervisorProfilePayload
  ): Promise<SupervisorProfile> {
    const response = await apiClient.put<{ message: string; data: SupervisorProfile }>(
      `/v1/supervisors/${id}`,
      payload
    )
    return response.data.data
  },

  /**
   * Update supervisor student capacity (Coordinator / Admin only).
   */
  async updateCapacity(id: number, payload: UpdateCapacityPayload): Promise<SupervisorProfile> {
    const response = await apiClient.post<{ message: string; data: SupervisorProfile }>(
      `/v1/supervisors/${id}/capacity`,
      payload
    )
    return response.data.data
  },

  /**
   * Get capacity audit history for a supervisor.
   */
  async getCapacityHistory(id: number): Promise<SupervisorCapacityHistory[]> {
    const response = await apiClient.get<{ data: SupervisorCapacityHistory[] }>(
      `/v1/supervisors/${id}/capacity-history`
    )
    return response.data.data
  },

  /**
   * Fetch all tags assigned to a supervisor.
   */
  async getSupervisorTags(id: number): Promise<Tag[]> {
    const response = await apiClient.get<{ data: Tag[] }>(`/v1/supervisors/${id}/tags`)
    return response.data.data
  },

  /**
   * Add or link a tag to a supervisor profile.
   */
  async addSupervisorTag(id: number, payload: { name?: string; tag_id?: number }): Promise<Tag> {
    const response = await apiClient.post<{ message: string; data: Tag }>(
      `/v1/supervisors/${id}/tags`,
      payload
    )
    return response.data.data
  },

  /**
   * Remove a tag from a supervisor profile.
   */
  async removeSupervisorTag(id: number, tagId: number): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(
      `/v1/supervisors/${id}/tags/${tagId}`
    )
    return response.data
  },

  /**
   * Fetch all available domain tags in the platform.
   */
  async getAllTags(search?: string): Promise<Tag[]> {
    const response = await apiClient.get<{ data: Tag[] }>('/v1/tags', {
      params: search ? { search } : {},
    })
    return response.data.data
  },
}
