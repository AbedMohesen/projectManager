import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { coordinatorService } from '@/services/coordinatorService'
import type { CoordinatorTeamFilters, TransferTeamPayload } from '@/types/coordinator'

export const COORDINATOR_KEYS = {
  teams: (filters?: CoordinatorTeamFilters) => ['coordinator', 'teams', filters] as const,
  incompleteLocks: (status?: string) => ['coordinator', 'incomplete-locks', status] as const,
  unassignedStudents: (termId?: number) => ['coordinator', 'unassigned-students', termId] as const,
}

export function useCoordinatorTeams(filters?: CoordinatorTeamFilters) {
  return useQuery({
    queryKey: COORDINATOR_KEYS.teams(filters),
    queryFn: () => coordinatorService.getTeams(filters),
  })
}

export function useIncompleteLocks(status?: string) {
  return useQuery({
    queryKey: COORDINATOR_KEYS.incompleteLocks(status),
    queryFn: () => coordinatorService.getIncompleteLocks(status),
  })
}

export function useUnassignedStudents(termId?: number) {
  return useQuery({
    queryKey: COORDINATOR_KEYS.unassignedStudents(termId),
    queryFn: () => coordinatorService.getUnassignedStudents(termId),
  })
}

export function useUnlockTeamMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ teamId, reason }: { teamId: number; reason?: string }) =>
      coordinatorService.unlockTeam(teamId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'teams'] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}

export function useBulkLockMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (supervisorId: number) => coordinatorService.bulkLock(supervisorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'teams'] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}

export function useTransferTeamMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ teamId, payload }: { teamId: number; payload: TransferTeamPayload }) =>
      coordinatorService.transferTeam(teamId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'teams'] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'unassigned-students'] })
    },
  })
}

export function useAssignStudentMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ teamId, studentId }: { teamId: number; studentId: number }) =>
      coordinatorService.assignStudent(teamId, studentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'teams'] })
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'unassigned-students'] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}

export function useApproveIncompleteLockMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ requestId, notes }: { requestId: number; notes?: string }) =>
      coordinatorService.approveIncompleteLock(requestId, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'incomplete-locks'] })
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'teams'] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}

export function useRejectIncompleteLockMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ requestId, notes }: { requestId: number; notes?: string }) =>
      coordinatorService.rejectIncompleteLock(requestId, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'incomplete-locks'] })
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'teams'] })
    },
  })
}

export function useRequestIncompleteLockMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ teamId, reason }: { teamId: number; reason?: string }) =>
      coordinatorService.requestIncompleteLock(teamId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coordinator', 'incomplete-locks'] })
      queryClient.invalidateQueries({ queryKey: ['teams'] })
    },
  })
}
