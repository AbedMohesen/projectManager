/**
 * Types for Exporting Grades, Final Lists, and Audit Logs (Phase 1.2.5).
 */

export type ExportFormat = 'excel' | 'pdf'

export interface ExportFilters {
  academic_term_id?: number
  department_id?: number
  faculty_id?: number
  supervisor_id?: number
  status?: string
  search?: string
}

export interface StudentGradePreview {
  student_id: number
  student_name: string
  student_email: string
  department_name: string
  team_id: number
  team_name: string
  supervisor_name: string
  numeric_score: number
  is_passed: boolean
}

export interface GradesPreviewData {
  termName: string
  departmentName: string
  facultyName: string
  supervisorName: string
  students: StudentGradePreview[]
  totalTeams: number
  totalStudents: number
  avgScore: number
  passRate: number
}

export interface TeamFinalListPreview {
  id: number
  name: string
  department_name: string
  supervisor_name: string
  leader_name: string
  members_count: number
  status: string
  status_label: string
  locked_at: string | null
}

export interface FinalListsPreviewData {
  termName: string
  departmentName: string
  facultyName: string
  supervisorName: string
  teams: TeamFinalListPreview[]
  totalTeams: number
  lockedTeamsCount: number
  totalStudentsCount: number
  completionRate: number
}
