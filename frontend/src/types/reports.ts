/**
 * Types for Analytical Reports & Coordinator KPIs (Phase 1.2.4, FR-30, FR-30أ, FR-30ج).
 */

export interface ProgressReport {
  team_id: number
  team_name: string
  team_status: 'forming' | 'locked' | 'archived'
  academic_term_id: number
  academic_term_name: string
  faculty_id: number
  faculty_name?: string
  department_id: number
  department_name?: string
  supervisor_id: number
  supervisor_name: string
  leader_id?: number
  leader_name?: string
  members_count: number
  total_stages: number
  submitted_stages: number
  evaluated_stages: number
  passed_stages: number
  late_submissions_count: number
  completion_rate: number
  last_submission_at?: string | null
}

export interface DistributionReport {
  supervisor_id: number
  supervisor_name: string
  supervisor_email: string
  department_id: number
  department_name?: string
  faculty_id: number
  faculty_name?: string
  academic_term_id: number
  academic_term_name: string
  capacity: number
  is_accepting_registrations: boolean
  registered_students_count: number
  waitlist_count: number
  forming_teams_count: number
  locked_teams_count: number
  total_teams_count: number
  capacity_utilization: number
}

export interface PerformanceReport {
  team_id: number
  team_name: string
  academic_term_id: number
  academic_term_name: string
  faculty_id: number
  faculty_name?: string
  department_id: number
  department_name?: string
  supervisor_id: number
  supervisor_name: string
  evaluations_count: number
  numeric_evaluations_count: number
  pass_fail_evaluations_count: number
  passed_count: number
  failed_count: number
  average_score: number
  min_score: number
  max_score: number
  last_evaluated_at?: string | null
}

export interface ActivityReport {
  team_id: number
  team_name: string
  academic_term_id: number
  academic_term_name: string
  faculty_id: number
  faculty_name?: string
  department_id: number
  department_name?: string
  supervisor_id: number
  supervisor_name: string
  total_meetings: number
  completed_meetings: number
  minutes_count: number
  supervisor_notes_count: number
  messages_count: number
  revision_requests_count: number
  open_revision_requests: number
}

export interface KpiSummary {
  total_teams: number
  locked_teams: number
  forming_teams: number
  total_students_in_teams: number
  total_registered_students: number
  total_waitlist: number
  total_supervisors: number
  total_capacity: number
  capacity_utilization_rate: number
  average_completion_rate: number
  average_score: number
  total_meetings: number
  total_minutes: number
  total_messages: number
  total_revisions: number
  late_submissions_count: number
}

export interface ReportFilters {
  academic_term_id?: number | string
  department_id?: number | string
  faculty_id?: number | string
  supervisor_id?: number | string
  team_id?: number | string
  team_status?: string
  search?: string
}
