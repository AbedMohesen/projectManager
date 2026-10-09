import { apiClient } from './apiClient'
import type {
  AcademicTerm,
  AcademicTermPayload,
  Department,
  DepartmentPayload,
  Faculty,
  FacultyPayload,
} from '@/types/academic'

export const academicService = {
  // ─── Faculties ──────────────────────────────────────────────────────────────
  async getFaculties(activeOnly = false): Promise<Faculty[]> {
    const params = activeOnly ? { active_only: true } : {}
    const response = await apiClient.get<{ data: Faculty[] }>('/v1/faculties', { params })
    return response.data.data
  },

  async getFaculty(id: number): Promise<Faculty> {
    const response = await apiClient.get<{ data: Faculty }>(`/v1/faculties/${id}`)
    return response.data.data
  },

  async createFaculty(payload: FacultyPayload): Promise<Faculty> {
    const response = await apiClient.post<{ message: string; data: Faculty }>('/v1/faculties', payload)
    return response.data.data
  },

  async updateFaculty(id: number, payload: FacultyPayload): Promise<Faculty> {
    const response = await apiClient.put<{ message: string; data: Faculty }>(`/v1/faculties/${id}`, payload)
    return response.data.data
  },

  async deleteFaculty(id: number): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/v1/faculties/${id}`)
    return response.data
  },

  // ─── Departments ────────────────────────────────────────────────────────────
  async getDepartments(facultyId?: number, activeOnly = false): Promise<Department[]> {
    const params: Record<string, string | number | boolean> = {}
    if (facultyId) params.faculty_id = facultyId
    if (activeOnly) params.active_only = true

    const response = await apiClient.get<{ data: Department[] }>('/v1/departments', { params })
    return response.data.data
  },

  async createDepartment(payload: DepartmentPayload): Promise<Department> {
    const response = await apiClient.post<{ message: string; data: Department }>('/v1/departments', payload)
    return response.data.data
  },

  async updateDepartment(id: number, payload: DepartmentPayload): Promise<Department> {
    const response = await apiClient.put<{ message: string; data: Department }>(`/v1/departments/${id}`, payload)
    return response.data.data
  },

  async deleteDepartment(id: number): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/v1/departments/${id}`)
    return response.data
  },

  // ─── Academic Terms ─────────────────────────────────────────────────────────
  async getAcademicTerms(activeOnly = false): Promise<AcademicTerm[]> {
    const params = activeOnly ? { active_only: true } : {}
    const response = await apiClient.get<{ data: AcademicTerm[] }>('/v1/academic-terms', { params })
    return response.data.data
  },

  async createAcademicTerm(payload: AcademicTermPayload): Promise<AcademicTerm> {
    const response = await apiClient.post<{ message: string; data: AcademicTerm }>('/v1/academic-terms', payload)
    return response.data.data
  },

  async updateAcademicTerm(id: number, payload: AcademicTermPayload): Promise<AcademicTerm> {
    const response = await apiClient.put<{ message: string; data: AcademicTerm }>(`/v1/academic-terms/${id}`, payload)
    return response.data.data
  },

  async deleteAcademicTerm(id: number): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/v1/academic-terms/${id}`)
    return response.data
  },

  async activateAcademicTerm(id: number): Promise<AcademicTerm> {
    const response = await apiClient.post<{ message: string; data: AcademicTerm }>(`/v1/academic-terms/${id}/activate`)
    return response.data.data
  },
}
