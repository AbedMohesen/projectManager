import axios, { type AxiosInstance } from 'axios'
import type {
  ApiValidationError,
  AuthLoginResponse,
  AuthMeResponse,
  AuthRegisterResponse,
  LoginPayload,
  RegisterPayload,
} from '@/types/auth'

/**
 * Axios instance configured for the platform's Laravel API.
 * Base URL reads from Vite env var VITE_API_URL.
 */
const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  withCredentials: false, // Sanctum token-based auth, not cookie-based
})

// ─── Request Interceptor — Attach Bearer Token ────────────────────────────────
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// ─── Response Interceptor — Handle 401 ───────────────────────────────────────
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear stale auth state and redirect to login
      localStorage.removeItem('auth_token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// ─── Auth API Calls ───────────────────────────────────────────────────────────

export const authApi = {
  /**
   * POST /api/v1/auth/login
   */
  login: async (payload: LoginPayload): Promise<AuthLoginResponse> => {
    const { data } = await apiClient.post<AuthLoginResponse>('/v1/auth/login', payload)
    return data
  },

  /**
   * POST /api/v1/auth/register
   */
  register: async (payload: RegisterPayload): Promise<AuthRegisterResponse> => {
    const { data } = await apiClient.post<AuthRegisterResponse>('/v1/auth/register', payload)
    return data
  },

  /**
   * POST /api/v1/auth/logout
   */
  logout: async (): Promise<void> => {
    await apiClient.post('/v1/auth/logout')
  },

  /**
   * GET /api/v1/auth/me
   */
  me: async (): Promise<AuthMeResponse> => {
    const { data } = await apiClient.get<AuthMeResponse>('/v1/auth/me')
    return data
  },
}

/**
 * Extract a human-readable error message from an Axios error.
 * Handles Laravel validation errors (422) and generic server errors.
 */
export function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data as ApiValidationError | undefined
    if (responseData?.errors) {
      // Return the first validation error message
      const firstField = Object.keys(responseData.errors)[0]
      return responseData.errors[firstField]?.[0] ?? 'خطأ في التحقق من البيانات.'
    }
    if (responseData?.message) {
      return responseData.message
    }
    if (error.response?.status === 500) {
      return 'حدث خطأ في الخادم. يرجى المحاولة لاحقاً.'
    }
  }
  return 'حدث خطأ غير متوقع.'
}

export { apiClient }
export default apiClient
