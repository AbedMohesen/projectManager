import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { registrationService } from '@/services/registrationService'
import type { RegisterPayload } from '@/types/registration'
import { useAuthStore } from '@/stores/authStore'

export function useMyRegistration() {
  const user = useAuthStore((s) => s.user)
  const isStudent = user?.role?.name === 'student'

  return useQuery({
    queryKey: ['registration', 'my'],
    queryFn: () => registrationService.getMyRegistration(),
    enabled: Boolean(isStudent),
    staleTime: 1000 * 60, // 1 minute
  })
}

export function useMyWaitlist() {
  const user = useAuthStore((s) => s.user)
  const isStudent = user?.role?.name === 'student'

  return useQuery({
    queryKey: ['waitlist', 'my'],
    queryFn: () => registrationService.getMyWaitlist(),
    enabled: Boolean(isStudent),
    staleTime: 1000 * 60,
  })
}

export function useRegisterSupervisor() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: RegisterPayload) => registrationService.register(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registration', 'my'] })
      queryClient.invalidateQueries({ queryKey: ['waitlist', 'my'] })
      queryClient.invalidateQueries({ queryKey: ['supervisors'] })
      queryClient.invalidateQueries({ queryKey: ['supervisor'] })
    },
  })
}

export function useCancelRegistration() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => registrationService.cancel(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registration', 'my'] })
      queryClient.invalidateQueries({ queryKey: ['supervisors'] })
      queryClient.invalidateQueries({ queryKey: ['supervisor'] })
    },
  })
}

export function useJoinWaitlist() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ supervisorId, reason }: { supervisorId: number; reason?: string }) =>
      registrationService.joinWaitlist(supervisorId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['waitlist', 'my'] })
    },
  })
}
