export interface Message {
  id: number
  conversation_id: number
  sender_id: number
  sender_name: string | null
  sender_role: string | null
  body: string
  created_at: string
  updated_at: string
}

export interface ConversationTeamSummary {
  id: number
  name: string | null
  status: string
  supervisor_id: number
  leader_id: number | null
  members_count?: number
  supervisor?: {
    id: number
    name?: string
  } | null
}

export interface ConversationLatestMessage {
  id: number
  sender_id: number
  sender_name?: string
  body: string
  created_at: string
}

export interface Conversation {
  id: number
  team_id: number
  status: 'active' | 'archived'
  archived_at: string | null
  is_archived: boolean
  team?: ConversationTeamSummary
  latest_message?: ConversationLatestMessage | null
  created_at: string
  updated_at: string
}

export interface SendMessagePayload {
  body: string
}

export interface ConversationListResponse {
  data: Conversation[]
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

export interface MessageListResponse {
  data: Message[]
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
