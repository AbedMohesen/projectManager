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
const MyTeamPage            = lazy(() => import('@/pages/MyTeamPage'))
const InvitationsPage       = lazy(() => import('@/pages/InvitationsPage'))
const CoordinatorTeamsPage       = lazy(() => import('@/pages/coordinator/CoordinatorTeamsPage'))
const IncompleteLockRequestsPage = lazy(() => import('@/pages/coordinator/IncompleteLockRequestsPage'))
const UnassignedStudentsPage     = lazy(() => import('@/pages/coordinator/UnassignedStudentsPage'))
const StageTemplatesPage         = lazy(() => import('@/pages/stages/StageTemplatesPage'))
const StageEditorPage            = lazy(() => import('@/pages/stages/StageEditorPage'))
const SubmissionPage             = lazy(() => import('@/pages/submissions/SubmissionPage'))
const EvaluationPage             = lazy(() => import('@/pages/evaluations/EvaluationPage'))
const EvaluationListPage         = lazy(() => import('@/pages/evaluations/EvaluationListPage'))
const NotificationsPage          = lazy(() => import('@/pages/NotificationsPage'))
const TeamConversationPage       = lazy(() => import('@/pages/TeamConversationPage'))
const MeetingsPage               = lazy(() => import('@/pages/meetings/MeetingsPage'))
const CreateMeetingPage          = lazy(() => import('@/pages/meetings/CreateMeetingPage'))
const MinutesPage                = lazy(() => import('@/pages/meetings/MinutesPage'))
const MinutesEditorPage          = lazy(() => import('@/pages/meetings/MinutesEditorPage'))
const CoordinatorDashboardPage   = lazy(() => import('@/pages/coordinator/CoordinatorDashboardPage'))
const ReportsPage                = lazy(() => import('@/pages/coordinator/ReportsPage'))
const ExportGradesPage           = lazy(() => import('@/pages/coordinator/ExportGradesPage'))
const ExportFinalListsPage       = lazy(() => import('@/pages/coordinator/ExportFinalListsPage'))
const UserGuidePage              = lazy(() => import('@/pages/help/UserGuidePage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

/**
 * Route guard: redirects unauthenticated users to /login,
 * and restricts access based on allowed roles.
 */
function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode
  allowedRoles?: string[]
}) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const token = localStorage.getItem('auth_token')

  if (!isAuthenticated || !token) {
    return <Navigate to="/login" replace />
  }

  // If roles are specified and user has a role, verify authorization
  if (allowedRoles && user?.role?.name && !allowedRoles.includes(user.role.name)) {
    return <Navigate to="/dashboard" replace />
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
            <Route
              path="/guide"
              element={
                <ProtectedRoute>
                  <UserGuidePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/help"
              element={
                <ProtectedRoute>
                  <UserGuidePage />
                </ProtectedRoute>
              }
            />

            {/* Admin Academic Structure routes (Admin only) */}
            <Route
              path="/admin/faculties"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <FacultiesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/departments"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DepartmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/academic-terms"
              element={
                <ProtectedRoute allowedRoles={['admin', 'coordinator']}>
                  <AcademicTermsPage />
                </ProtectedRoute>
              }
            />

            {/* Supervisors Directory & Profiles (Phase 1.0.4) — Directory only for students and admin */}
            <Route
              path="/supervisors"
              element={
                <ProtectedRoute allowedRoles={['student', 'admin', 'coordinator']}>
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

            {/* Team Formation & Invitations (Phase 1.0.6) */}
            <Route
              path="/team"
              element={
                <ProtectedRoute allowedRoles={['student', 'admin', 'coordinator']}>
                  <MyTeamPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/invitations"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <InvitationsPage />
                </ProtectedRoute>
              }
            />

            {/* Coordinator Analytics Dashboard & Reports (Phase 1.2.4, FR-30, FR-30a, FR-30c) */}
            <Route
              path="/coordinator/dashboard"
              element={
                <ProtectedRoute allowedRoles={['coordinator', 'admin']}>
                  <CoordinatorDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/reports"
              element={
                <ProtectedRoute allowedRoles={['coordinator', 'admin']}>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            {/* Exporting Center (Phase 1.2.5) */}
            <Route
              path="/coordinator/exports/grades"
              element={
                <ProtectedRoute allowedRoles={['coordinator', 'admin']}>
                  <ExportGradesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/exports/final-lists"
              element={
                <ProtectedRoute allowedRoles={['coordinator', 'admin']}>
                  <ExportFinalListsPage />
                </ProtectedRoute>
              }
            />

            {/* Coordinator Team Management & Locking (Phase 1.0.7) */}
            <Route
              path="/coordinator/teams"
              element={
                <ProtectedRoute allowedRoles={['coordinator', 'admin', 'supervisor']}>
                  <CoordinatorTeamsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/incomplete-locks"
              element={
                <ProtectedRoute allowedRoles={['coordinator', 'admin']}>
                  <IncompleteLockRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/unassigned"
              element={
                <ProtectedRoute allowedRoles={['coordinator', 'admin']}>
                  <UnassignedStudentsPage />
                </ProtectedRoute>
              }
            />

            {/* Stage Templates & Workflow Stages (Phase 1.1.1, FR-18) */}
            <Route
              path="/coordinator/stage-templates"
              element={
                <ProtectedRoute allowedRoles={['coordinator', 'admin']}>
                  <StageTemplatesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teams/:teamId/stages"
              element={
                <ProtectedRoute allowedRoles={['coordinator', 'admin', 'supervisor', 'student']}>
                  <StageEditorPage />
                </ProtectedRoute>
              }
            />

            {/* Submissions & Deliverables (Phase 1.1.2, FR-19, FR-20, FR-21, FR-22) */}
            <Route
              path="/stages/:stageId/submissions"
              element={
                <ProtectedRoute>
                  <SubmissionPage />
                </ProtectedRoute>
              }
            />

            {/* Stage Evaluation & Grading (Phase 1.1.4, FR-24, FR-25, FR-26) */}
            <Route
              path="/stages/:stageId/evaluation"
              element={
                <ProtectedRoute>
                  <EvaluationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/teams/:teamId/evaluations"
              element={
                <ProtectedRoute>
                  <EvaluationListPage />
                </ProtectedRoute>
              }
            />

            {/* In-Platform Notifications (Phase 1.1.5, FR-32, US-105) */}
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* Team Conversations & Messaging (Phase 1.2.1, FR-27, FR-27a, US-100) */}
            <Route
              path="/team/conversation"
              element={
                <ProtectedRoute allowedRoles={['student', 'supervisor']}>
                  <TeamConversationPage />
                </ProtectedRoute>
              }
            />

            {/* Meetings Scheduling & Management (Phase 1.2.2, FR-28, FR-28a, FR-28b, FR-28c) */}
            <Route
              path="/team/meetings"
              element={
                <ProtectedRoute>
                  <MeetingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/supervisor/meetings/create"
              element={
                <ProtectedRoute allowedRoles={['supervisor']}>
                  <CreateMeetingPage />
                </ProtectedRoute>
              }
            />

            {/* Meeting Minutes Management (Phase 1.2.3, FR-29, FR-29a, FR-29b, FR-29c) */}
            <Route
              path="/meetings/:meetingId/minutes"
              element={
                <ProtectedRoute>
                  <MinutesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/meetings/:meetingId/minutes/edit"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <MinutesEditorPage />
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
