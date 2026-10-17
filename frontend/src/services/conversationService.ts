import { apiClient } from './apiClient'
import type {
  Conversation,
  ConversationListResponse,
  Message,
  MessageListResponse,
  SendMessagePayload,
} from '@/types/conversation'

export const conversationService = {
  /**
   * Fetch conversations accessible to current user.
   * Student receives their team's conversation; Supervisor receives all supervised teams.
   */
  async getConversations(page = 1, perPage = 20): Promise<ConversationListResponse> {
    const response = await apiClient.get<ConversationListResponse>('/v1/conversations', {
      params: { page, per_page: perPage },
    })
    return response.data
  },

  /**
   * Fetch single conversation details by ID.
   */
  async getConversation(id: number): Promise<{ data: Conversation }> {
    const response = await apiClient.get<{ data: Conversation }>(`/v1/conversations/${id}`)
    return response.data
  },

  /**
   * Fetch paginated messages for a conversation channel.
   */
  async getMessages(conversationId: number, page = 1, perPage = 50): Promise<MessageListResponse> {
    const response = await apiClient.get<MessageListResponse>(
      `/v1/conversations/${conversationId}/messages`,
      {
        params: { page, per_page: perPage },
      }
    )
    return response.data
  },

  /**
   * Post a new message to a team conversation channel.
   */
  async sendMessage(conversationId: number, payload: SendMessagePayload): Promise<{ data: Message }> {
    const response = await apiClient.post<{ data: Message }>(
      `/v1/conversations/${conversationId}/messages`,
      payload
    )
    return response.data
  },

  /**
   * Archive conversation channel upon project completion (Supervisor only, FR-27b).
   */
  async archiveConversation(conversationId: number): Promise<{ data: Conversation; message: string }> {
    const response = await apiClient.post<{ data: Conversation; message: string }>(
      `/v1/conversations/${conversationId}/archive`
    )
    return response.data
  },
}
