import { describe, it, expect, vi, beforeEach } from 'vitest'
import { exportService } from '@/services/exportService'
import { apiClient } from '@/services/apiClient'

vi.mock('@/services/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}))

describe('exportService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('fetches grades preview data correctly', async () => {
    const mockPreviewData = {
      termName: 'خريف 2026',
      departmentName: 'علوم الحاسوب',
      facultyName: 'كلية الحاسوب',
      supervisorName: 'د. أحمد',
      students: [
        {
          student_id: 1,
          student_name: 'طالب تجريبي',
          student_email: 'student@example.com',
          department_name: 'علوم الحاسوب',
          team_id: 1,
          team_name: 'فريق الأمل',
          supervisor_name: 'د. أحمد',
          numeric_score: 92,
          is_passed: true,
        },
      ],
      totalTeams: 1,
      totalStudents: 1,
      avgScore: 92,
      passRate: 100,
    }

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: { data: mockPreviewData },
    })

    const result = await exportService.getGradesPreview({ academic_term_id: 1 })
    expect(apiClient.get).toHaveBeenCalledWith('/v1/exports/grades/preview', {
      params: { academic_term_id: 1 },
    })
    expect(result).toEqual(mockPreviewData)
  })

  it('fetches final lists preview data correctly', async () => {
    const mockPreviewData = {
      termName: 'خريف 2026',
      departmentName: 'كافة الأقسام',
      facultyName: 'كلية الحاسوب',
      supervisorName: 'جميع المشرفين',
      teams: [
        {
          id: 1,
          name: 'فريق 1',
          department_name: 'علوم الحاسوب',
          supervisor_name: 'د. محمد',
          leader_name: 'علي',
          members_count: 3,
          status: 'locked',
          status_label: 'مكتمل ومقفل',
          locked_at: '2026-10-15',
        },
      ],
      totalTeams: 1,
      lockedTeamsCount: 1,
      totalStudentsCount: 3,
      completionRate: 100,
    }

    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: { data: mockPreviewData },
    })

    const result = await exportService.getFinalListsPreview({ status: 'locked' })
    expect(apiClient.get).toHaveBeenCalledWith('/v1/exports/final-lists/preview', {
      params: { status: 'locked' },
    })
    expect(result).toEqual(mockPreviewData)
  })

  it('calls downloadGrades with blob responseType and correct params', async () => {
    const mockBlob = new Blob(['mock-binary-data'], { type: 'application/pdf' })
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: mockBlob,
      headers: {
        'content-disposition': 'attachment; filename="official_grades.pdf"',
      },
    })

    await exportService.downloadGrades({ academic_term_id: 2 }, 'pdf')

    expect(apiClient.get).toHaveBeenCalledWith('/v1/exports/grades', {
      params: { academic_term_id: 2, format: 'pdf' },
      responseType: 'blob',
    })
  })
})
