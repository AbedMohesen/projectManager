export interface NotificationItem {
  id: string
  user_id: number
  translation_key: string
  variables: Record<string, any>
  read_at: string | null
  is_read: boolean
  created_at: string
  updated_at: string
}

export interface NotificationListResponse {
  data: NotificationItem[]
  unread_count?: number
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

export interface UnreadCountResponse {
  unread_count: number
}
