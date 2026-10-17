export interface MeetingMinutesAuthor {
  id: number
  name: string
  email: string
}

export interface MeetingMinutesMeetingSummary {
  id: number
  title: string
  starts_at: string
  ends_at: string
  status: string
}

export interface MeetingMinutes {
  id: number
  meeting_id: number
  author_id: number
  content: string
  supervisor_note: string | null
  author?: MeetingMinutesAuthor
  meeting?: MeetingMinutesMeetingSummary
  created_at: string
  updated_at: string
}

export interface CreateMinutesPayload {
  content: string
}

export interface UpdateMinutesPayload {
  content: string
}

export interface AddSupervisorNotePayload {
  supervisor_note: string
}
