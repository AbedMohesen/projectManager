import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { meetingMinutesService } from '@/services/meetingMinutesService'
import type {
  AddSupervisorNotePayload,
  CreateMinutesPayload,
  UpdateMinutesPayload,
} from '@/types/meetingMinutes'

export const MINUTES_KEYS = {
  all: ['meeting-minutes'] as const,
  byMeeting: (meetingId: number) => [...MINUTES_KEYS.all, 'meeting', meetingId] as const,
  detail: (minuteId: number) => [...MINUTES_KEYS.all, 'detail', minuteId] as const,
}

export function useMeetingMinutesByMeeting(meetingId: number) {
  return useQuery({
    queryKey: MINUTES_KEYS.byMeeting(meetingId),
    queryFn: () => meetingMinutesService.getMinutesByMeeting(meetingId),
    enabled: Boolean(meetingId),
  })
}

export function useMeetingMinutes(minuteId: number) {
  return useQuery({
    queryKey: MINUTES_KEYS.detail(minuteId),
    queryFn: () => meetingMinutesService.getMinutes(minuteId),
    enabled: Boolean(minuteId),
  })
}

export function useCreateMinutesMutation(meetingId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateMinutesPayload) =>
      meetingMinutesService.createMinutes(meetingId, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(MINUTES_KEYS.byMeeting(meetingId), data)
      queryClient.invalidateQueries({ queryKey: ['meetings'] })
    },
  })
}

export function useUpdateMinutesMutation(minuteId: number, meetingId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: UpdateMinutesPayload) =>
      meetingMinutesService.updateMinutes(minuteId, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(MINUTES_KEYS.detail(minuteId), data)
      if (meetingId) {
        queryClient.setQueryData(MINUTES_KEYS.byMeeting(meetingId), data)
      }
      queryClient.invalidateQueries({ queryKey: ['meetings'] })
    },
  })
}

export function useAddSupervisorNoteMutation(minuteId: number, meetingId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: AddSupervisorNotePayload) =>
      meetingMinutesService.addSupervisorNote(minuteId, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(MINUTES_KEYS.detail(minuteId), data)
      if (meetingId) {
        queryClient.setQueryData(MINUTES_KEYS.byMeeting(meetingId), data)
      }
      queryClient.invalidateQueries({ queryKey: ['meetings'] })
    },
  })
}
