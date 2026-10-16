import type { Team } from './team'
import type { User } from './auth'
import type { SupervisorProfile } from './supervisor'

export interface IncompleteLockRequest {
  id: number
  team_id: number
  supervisor_id: number
  requested_by: number
  reason: string | null
  status: 'pending' | 'approved' | 'rejected'
  reviewed_by: number | null
  reviewed_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
  team?: Team
  supervisor?: SupervisorProfile
  requester?: User
  reviewer?: User | null
}

export interface UnassignedStudent {
  id: number
  name: string
  email: string
  university_id: string
  department?: string
  registered_at: string
  status: string
  status_label: string
}

export interface UnassignedSupervisorGroup {
  supervisor: {
    id: number
    name: string
    department?: string
  }
  count: number
  students: UnassignedStudent[]
}

export interface CoordinatorTeamFilters {
  status?: string
  supervisor_id?: number
  term_id?: number
  search?: string
}

export interface BulkLockPayload {
  supervisor_id: number
}

export interface TransferTeamPayload {
  new_supervisor_id: number
  reason?: string
}
