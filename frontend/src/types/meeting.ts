export type MeetingStatus = 'scheduled' | 'cancelled' | 'completed'

export interface MeetingTeamSummary {
  id: number
  name: string | null
  status: string
  supervisor_id: number
  leader_id: number | null
}

export interface MeetingSupervisorSummary {
  id: number
  user_id: number
  name: string | null
  email: string | null
}

export interface Meeting {
  id: number
  team_id: number
  supervisor_id: number
  title: string
  starts_at: string
  ends_at: string
  meeting_url: string | null
  status: MeetingStatus
  status_label?: string | null
  cancelled_at: string | null
  is_cancelled: boolean
  is_scheduled: boolean
  is_completed: boolean
  team?: MeetingTeamSummary
  supervisor?: MeetingSupervisorSummary
  created_at: string
  updated_at: string
}

export interface CreateMeetingPayload {
  team_id: number
  title: string
  starts_at: string
  ends_at: string
  meeting_url?: string | null
}

export interface UpdateMeetingPayload {
  title?: string
  starts_at?: string
  ends_at?: string
  meeting_url?: string | null
}

export interface MeetingListParams {
  team_id?: number
  supervisor_id?: number
  status?: string
  from?: string
  to?: string
  page?: number
  per_page?: number
}

export interface MeetingListResponse {
  data: Meeting[]
  links?: {
    first: string
    last: string
    prev: string | null
    next: string | null
  }
  meta?: {
    current_page: number
    from: number | null
    last_page: number
    path: string
    per_page: number
    to: number | null
    total: number
  }
}
