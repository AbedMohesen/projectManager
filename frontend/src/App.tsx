import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Suspense, lazy } from 'react'
import { useAuthStore } from '@/stores/authStore'

// Lazy-loaded pages for code splitting
const LoginPage         = lazy(() => import('@/pages/LoginPage'))
const RegisterPage      = lazy(() => import('@/pages/RegisterPage'))
const DashboardPage     = lazy(() => import('@/pages/DashboardPage'))
const FacultiesPage         = lazy(() => import('@/pages/admin/FacultiesPage'))
const DepartmentsPage       = lazy(() => import('@/pages/admin/DepartmentsPage'))
const AcademicTermsPage     = lazy(() => import('@/pages/admin/AcademicTermsPage'))
const SupervisorsListPage   = lazy(() => import('@/pages/SupervisorsListPage'))
const SupervisorProfilePage = lazy(() => import('@/pages/SupervisorProfilePage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

/**
 * Route guard: redirects unauthenticated users to /login.
 */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const token = localStorage.getItem('auth_token')

  if (!isAuthenticated || !token) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

/**
 * Route guard: redirects authenticated users away from auth pages.
 */
function GuestRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const token = localStorage.getItem('auth_token')

  if (isAuthenticated && token) {
    return <Navigate to="/dashboard" replace />
  }

  return <>{children}</>
}

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-[#1e40af] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-[#64748b]">جاري التحميل...</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Root redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Guest-only routes (auth) */}
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <LoginPage />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute>
                  <RegisterPage />
                </GuestRoute>
              }
            />

            {/* Protected routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Academic Structure routes */}
            <Route
              path="/admin/faculties"
              element={
                <ProtectedRoute>
                  <FacultiesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/departments"
              element={
                <ProtectedRoute>
                  <DepartmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/academic-terms"
              element={
                <ProtectedRoute>
                  <AcademicTermsPage />
                </ProtectedRoute>
              }
            />

            {/* Supervisors Directory & Profiles (Phase 1.0.4) */}
            <Route
              path="/supervisors"
              element={
                <ProtectedRoute>
                  <SupervisorsListPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/supervisors/:id"
              element={
                <ProtectedRoute>
                  <SupervisorProfilePage />
                </ProtectedRoute>
              }
            />

            {/* 404 fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
