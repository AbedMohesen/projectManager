import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { meetingService } from '@/services/meetingService'
import type {
  CreateMeetingPayload,
  MeetingListParams,
  UpdateMeetingPayload,
} from '@/types/meeting'

export const MEETING_KEYS = {
  all: ['meetings'] as const,
  lists: () => [...MEETING_KEYS.all, 'list'] as const,
  list: (params?: MeetingListParams) => [...MEETING_KEYS.lists(), params] as const,
  details: () => [...MEETING_KEYS.all, 'detail'] as const,
  detail: (id: number) => [...MEETING_KEYS.details(), id] as const,
}

export function useMeetings(params?: MeetingListParams) {
  return useQuery({
    queryKey: MEETING_KEYS.list(params),
    queryFn: () => meetingService.getMeetings(params),
  })
}

export function useMeeting(id: number) {
  return useQuery({
    queryKey: MEETING_KEYS.detail(id),
    queryFn: () => meetingService.getMeeting(id),
    enabled: Boolean(id),
  })
}

export function useCreateMeetingMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateMeetingPayload) => meetingService.createMeeting(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: MEETING_KEYS.lists() })
    },
  })
}

export function useUpdateMeetingMutation(id: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: UpdateMeetingPayload) => meetingService.updateMeeting(id, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(MEETING_KEYS.detail(id), data)
      queryClient.invalidateQueries({ queryKey: MEETING_KEYS.lists() })
    },
  })
}

export function useCancelMeetingMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => meetingService.cancelMeeting(id),
    onSuccess: (data, id) => {
      queryClient.setQueryData(MEETING_KEYS.detail(id), data)
      queryClient.invalidateQueries({ queryKey: MEETING_KEYS.lists() })
    },
  })
}
