import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { conversationService } from '@/services/conversationService'
import { getEcho } from '@/services/echo'
import { useAuthStore } from '@/stores/authStore'
import type {
  Message,
  MessageListResponse,
  SendMessagePayload,
} from '@/types/conversation'

export const CONVERSATION_KEYS = {
  all: ['conversations'] as const,
  lists: () => [...CONVERSATION_KEYS.all, 'list'] as const,
  detail: (id: number) => [...CONVERSATION_KEYS.all, 'detail', id] as const,
  messages: (id: number) => [...CONVERSATION_KEYS.all, 'messages', id] as const,
}

/**
 * Hook to fetch conversations available to the user.
 */
export function useConversations(page = 1, perPage = 20) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  return useQuery({
    queryKey: [...CONVERSATION_KEYS.lists(), page, perPage],
    queryFn: () => conversationService.getConversations(page, perPage),
    enabled: isAuthenticated,
    staleTime: 10_000,
  })
}

/**
 * Hook to fetch a single conversation by ID.
 */
export function useConversation(id?: number) {
  return useQuery({
    queryKey: CONVERSATION_KEYS.detail(id ?? 0),
    queryFn: () => conversationService.getConversation(id!),
    enabled: !!id && id > 0,
    staleTime: 10_000,
  })
}

/**
 * Hook to fetch messages for a specific conversation.
 */
export function useMessages(conversationId?: number, page = 1, perPage = 100) {
  return useQuery({
    queryKey: [...CONVERSATION_KEYS.messages(conversationId ?? 0), page, perPage],
    queryFn: () => conversationService.getMessages(conversationId!, page, perPage),
    enabled: !!conversationId && conversationId > 0,
    staleTime: 5_000,
    refetchInterval: 15_000, // Background polling fallback
  })
}

/**
 * Hook to send a new message in a conversation.
 */
export function useSendMessage(conversationId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SendMessagePayload) => {
      if (!conversationId) throw new Error('No active conversation selected.')
      return conversationService.sendMessage(conversationId, payload)
    },
    onSuccess: (response) => {
      if (!conversationId) return

      const newMessage: Message = response.data

      // Optimistically append the new message to the active messages cache
      queryClient.setQueriesData<MessageListResponse>(
        { queryKey: CONVERSATION_KEYS.messages(conversationId) },
        (oldData) => {
          if (!oldData) {
            return {
              data: [newMessage],
            }
          }
          // Avoid duplicate insertion
          if (oldData.data.some((m) => m.id === newMessage.id)) {
            return oldData
          }
          return {
            ...oldData,
            data: [...oldData.data, newMessage],
          }
        }
      )

      // Invalidate list to refresh latest message previews
      queryClient.invalidateQueries({ queryKey: CONVERSATION_KEYS.lists() })
    },
  })
}

/**
 * Hook to archive a conversation (Supervisor only).
 */
export function useArchiveConversation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (conversationId: number) => conversationService.archiveConversation(conversationId),
    onSuccess: (_data, conversationId) => {
      queryClient.invalidateQueries({ queryKey: CONVERSATION_KEYS.detail(conversationId) })
      queryClient.invalidateQueries({ queryKey: CONVERSATION_KEYS.lists() })
    },
  })
}

/**
 * Hook to subscribe to real-time incoming messages via Laravel Echo.
 */
export function useConversationSubscription(conversationId?: number) {
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  useEffect(() => {
    if (!isAuthenticated || !user?.id || !conversationId || conversationId <= 0) {
      return
    }

    const echo = getEcho()
    if (!echo) return

    const channelName = `conversations.${conversationId}`
    const channel = echo.private(channelName)

    const handleMessageSent = (event: any) => {
      const incomingMessage: Message = {
        id: event.id,
        conversation_id: event.conversation_id,
        sender_id: event.sender_id,
        sender_name: event.sender_name ?? null,
        sender_role: event.sender_role ?? null,
        body: event.body,
        created_at: event.created_at,
        updated_at: event.updated_at ?? event.created_at,
      }

      // Append to messages cache
      queryClient.setQueriesData<MessageListResponse>(
        { queryKey: CONVERSATION_KEYS.messages(conversationId) },
        (oldData) => {
          if (!oldData) {
            return { data: [incomingMessage] }
          }
          if (oldData.data.some((m) => m.id === incomingMessage.id)) {
            return oldData
          }
          return {
            ...oldData,
            data: [...oldData.data, incomingMessage],
          }
        }
      )

      // Refresh conversations list to update preview
      queryClient.invalidateQueries({ queryKey: CONVERSATION_KEYS.lists() })
    }

    channel.listen('.MessageSent', handleMessageSent)
    channel.listen('MessageSent', handleMessageSent)

    return () => {
      channel.stopListening('.MessageSent')
      channel.stopListening('MessageSent')
      echo.leave(channelName)
    }
  }, [conversationId, isAuthenticated, user?.id, queryClient])
}
