import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { teamService } from '@/services/teamService'
import { useAuthStore } from '@/stores/authStore'
import type { CreateTeamPayload } from '@/types/team'

export function useMyTeam() {
  const user = useAuthStore((s) => s.user)
  const isStudent = user?.role?.name === 'student'

  return useQuery({
    queryKey: ['teams', 'my'],
    queryFn: () => teamService.getMyTeam(),
    enabled: Boolean(isStudent),
    staleTime: 1000 * 30, // 30 seconds
  })
}

export function useCreateTeam() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: CreateTeamPayload) => teamService.createTeam(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', 'my'] })
      queryClient.invalidateQueries({ queryKey: ['invitations', 'my'] })
    },
  })
}

export function useAvailableStudents(teamId?: number) {
  return useQuery({
    queryKey: ['teams', teamId, 'available-students'],
    queryFn: () => (teamId ? teamService.getAvailableStudents(teamId) : []),
    enabled: Boolean(teamId),
  })
}

export function useSendInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ teamId, studentId }: { teamId: number; studentId: number }) =>
      teamService.sendInvitation(teamId, studentId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['teams', 'my'] })
      queryClient.invalidateQueries({ queryKey: ['teams', variables.teamId, 'available-students'] })
    },
  })
}

export function useRemoveMember() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ teamId, studentId }: { teamId: number; studentId: number }) =>
      teamService.removeMember(teamId, studentId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['teams', 'my'] })
      queryClient.invalidateQueries({ queryKey: ['teams', variables.teamId, 'available-students'] })
    },
  })
}

export function useLeaveTeam() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (teamId: number) => teamService.leaveTeam(teamId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', 'my'] })
    },
  })
}

export function useMyInvitations() {
  const user = useAuthStore((s) => s.user)
  const isStudent = user?.role?.name === 'student'

  return useQuery({
    queryKey: ['invitations', 'my'],
    queryFn: () => teamService.getMyInvitations(),
    enabled: Boolean(isStudent),
    staleTime: 1000 * 30,
  })
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (invitationId: number) => teamService.acceptInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', 'my'] })
      queryClient.invalidateQueries({ queryKey: ['invitations', 'my'] })
    },
  })
}

export function useRejectInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (invitationId: number) => teamService.rejectInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations', 'my'] })
    },
  })
}

export function useCancelInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (invitationId: number) => teamService.cancelInvitation(invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams', 'my'] })
    },
  })
}
