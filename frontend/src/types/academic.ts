/**
 * Academic Structure TypeScript types.
 * Source: Database Schema §3, §4, §5, §5.1.
 */

export interface Faculty {
  id: number
  name: string
  code: string
  is_active: boolean
  departments_count?: number
  departments?: Department[]
  created_at: string
  updated_at: string
}

export interface Department {
  id: number
  faculty_id: number
  name: string
  code: string
  is_active: boolean
  faculty?: Faculty
  created_at: string
  updated_at: string
}

export interface AcademicTermSetting {
  id: number
  academic_term_id: number
  team_size: number
  registration_opens_at: string | null
  registration_closes_at: string | null
  team_formation_opens_at: string | null
  team_formation_closes_at: string | null
  created_at: string
  updated_at: string
}

export interface AcademicTerm {
  id: number
  name: string
  starts_at: string
  ends_at: string
  is_active: boolean
  settings?: AcademicTermSetting | null
  created_at: string
  updated_at: string
}

// ─── Payloads ─────────────────────────────────────────────────────────────────

export interface FacultyPayload {
  name: string
  code: string
  is_active?: boolean
}

export interface DepartmentPayload {
  faculty_id: number
  name: string
  code: string
  is_active?: boolean
}

export interface AcademicTermPayload {
  name: string
  starts_at: string
  ends_at: string
  is_active?: boolean
  team_size?: number
  registration_opens_at?: string | null
  registration_closes_at?: string | null
  team_formation_opens_at?: string | null
  team_formation_closes_at?: string | null
}
