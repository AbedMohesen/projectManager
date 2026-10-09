import { type User } from './auth'

export interface Tag {
  id: number
  name: string
  created_at?: string
  updated_at?: string
  supervisor_profiles_count?: number
}

export interface SupervisorProfile {
  id: number
  user_id: number
  user?: User
  capacity: number
  bio: string | null
  is_accepting_registrations: boolean
  active_registrations_count?: number
  remaining_capacity?: number
  tags?: Tag[]
  created_at: string
  updated_at: string
}

export interface SupervisorCapacityHistory {
  id: number
  supervisor_profile_id: number
  old_capacity: number | null
  new_capacity: number
  changed_by: number
  changed_by_user?: User
  created_at: string
}

export interface SupervisorFilters {
  search?: string
  department_id?: number
  faculty_id?: number
  tag_id?: number
  is_accepting_registrations?: boolean
  page?: number
  per_page?: number
}

export interface UpdateSupervisorProfilePayload {
  bio?: string | null
  is_accepting_registrations?: boolean
  tag_ids?: number[]
}

export interface UpdateCapacityPayload {
  capacity: number
}
