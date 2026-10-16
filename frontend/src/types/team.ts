import type { User } from './auth'
import type { SupervisorProfile } from './supervisor'
import type { AcademicTerm } from './academic'

export type TeamStatus = 'forming' | 'locked' | 'closed'
export type TeamInvitationStatus = 'pending' | 'accepted' | 'rejected' | 'expired' | 'cancelled'

export interface TeamMember {
  id: number
  team_id: number
  student_id: number
  joined_at: string
  left_at: string | null
  created_at: string
  student?: User
}

export interface TeamInvitation {
  id: number
  team_id: number
  invited_student_id: number
  invited_by: number
  status: TeamInvitationStatus
  status_label: string
  responded_at: string | null
  created_at: string
  invited_student?: User
  invited_by_user?: User
  team?: Team
}

export interface Team {
  id: number
  academic_term_id: number
  supervisor_id: number
  leader_id: number | null
  name: string
  team_size_limit: number
  status: TeamStatus
  status_label: string
  active_members_count: number
  remaining_spots: number
  is_locked: boolean
  locked_at: string | null
  closed_at: string | null
  created_at: string
  updated_at: string
  leader?: User
  supervisor?: SupervisorProfile
  academic_term?: AcademicTerm
  members?: TeamMember[]
  pending_invitations?: TeamInvitation[]
  latest_incomplete_lock_request?: { id: number; status: string; reason?: string | null } | null
  latestIncompleteLockRequest?: { id: number; status: string; reason?: string | null } | null
}

export interface CreateTeamPayload {
  name?: string
}

export interface InviteMemberPayload {
  invited_student_id: number
}
