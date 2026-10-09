import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { authApi, extractErrorMessage } from '@/services/apiClient'
import { useAuthStore } from '@/stores/authStore'
import type { LoginPayload, RegisterPayload } from '@/types/auth'

/**
 * useAuth — centralized authentication hook.
 *
 * Provides:
 * - Current user state from Zustand store
 * - login / register / logout mutations
 * - fetchMe query for refreshing user on mount
 *
 * Usage:
 *   const { user, isAuthenticated, loginMutation, logoutMutation } = useAuth()
 */
export function useAuth() {
  const { user, isAuthenticated, setAuth, clearAuth, updateUser } = useAuthStore()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // ─── Fetch current user (on mount, when token exists) ──────────────────────
  const meQuery = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const response = await authApi.me()
      updateUser(response.data)
      return response.data
    },
    enabled: !!localStorage.getItem('auth_token') && !user,
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  // ─── Login ─────────────────────────────────────────────────────────────────
  const loginMutation = useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: (response) => {
      setAuth(response.data.user, response.data.token)
      navigate('/dashboard', { replace: true })
    },
  })

  // ─── Register ──────────────────────────────────────────────────────────────
  const registerMutation = useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    // Registration does NOT auto-login; account must be activated by admin
    onSuccess: () => {
      navigate('/login', {
        state: { registrationSuccess: true },
        replace: true,
      })
    },
  })

  // ─── Logout ────────────────────────────────────────────────────────────────
  const logoutMutation = useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      // Always clear local state even if server call fails
      clearAuth()
      queryClient.clear()
      navigate('/login', { replace: true })
    },
  })

  return {
    // State
    user,
    isAuthenticated,
    isLoadingUser: meQuery.isLoading,

    // Mutations
    loginMutation,
    registerMutation,
    logoutMutation,

    // Helpers
    extractErrorMessage,
  }
}
