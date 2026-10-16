export type SubmissionStatus = 'draft' | 'submitted' | 'locked' | 'revision_requested'

export type SubmissionVersionKind = 'original' | 'latest'

export interface SubmissionVersion {
  id: number
  submission_id: number
  version_number: number
  kind: SubmissionVersionKind
  storage_disk: string
  storage_key: string
  original_filename: string
  mime_type: string
  size_bytes: number
  sha256?: string | null
  created_by: number
  created_at: string
  deleted_at?: string | null
  createdBy?: {
    id: number
    name: string
    university_email: string
  }
}

export interface Submission {
  id: number
  stage_id: number
  team_id: number
  submitted_by: number
  status: SubmissionStatus
  submitted_at: string | null
  is_late: boolean
  text_content?: string | null
  external_url?: string | null
  created_at: string
  updated_at: string
  versions?: SubmissionVersion[]
  originalVersion?: SubmissionVersion
  latestVersion?: SubmissionVersion
  submittedBy?: {
    id: number
    name: string
    university_email: string
  }
  stage?: {
    id: number
    name: string
    description?: string | null
    due_at: string
    weight: number
    evaluation_type: 'pass_fail' | 'numeric'
    is_locked: boolean
  }
  team?: {
    id: number
    name: string
    leader_id?: number
    supervisor_id?: number
    supervisor?: {
      id: number
      user_id: number
    }
  }
  revisionRequests?: SubmissionRevisionRequest[]
  latestRevisionRequest?: SubmissionRevisionRequest
  openRevisionRequest?: SubmissionRevisionRequest
}

export type RevisionRequestStatus = 'open' | 'resolved' | 'cancelled'

export interface SubmissionRevisionRequest {
  id: number
  submission_id: number
  requested_by: number
  notes: string
  status: RevisionRequestStatus
  resolved_at?: string | null
  created_at: string
  updated_at: string
  requestedBy?: {
    id: number
    name: string
    university_email: string
  }
}

export interface SubmitPayload {
  file?: File | null
  text_content?: string
  external_url?: string
}

export interface RequestRevisionPayload {
  notes: string
}

