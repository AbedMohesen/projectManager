import type { SupervisorProfile } from './supervisor'
import type { User } from './auth'
import type { AcademicTerm } from './academic'

export type RegistrationStatus = 'active' | 'cancelled' | 'completed'
export type WaitlistStatus = 'pending' | 'resolved' | 'cancelled'

export interface SupervisorRegistration {
  id: number
  student_id: number
  supervisor_id: number
  academic_term_id: number
  status: RegistrationStatus
  status_label: string
  registered_at: string
  cancelled_at: string | null
  created_at: string
  supervisor?: SupervisorProfile
  student?: User
  academic_term?: AcademicTerm
}

export interface Waitlist {
  id: number
  student_id: number
  supervisor_id: number
  academic_term_id: number
  reason: string
  status: WaitlistStatus
  status_label: string
  created_at: string
  resolved_at: string | null
  supervisor?: SupervisorProfile
}

export interface RegisterPayload {
  supervisor_id: number
}

export interface CapacityFullErrorResponse {
  message: string
  code: 'CAPACITY_FULL'
  alternatives: SupervisorProfile[]
}
