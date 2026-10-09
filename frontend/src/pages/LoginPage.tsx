import { useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { GraduationCap } from 'lucide-react'
import { LoginForm } from '@/components/auth/LoginForm'
import { useAuth } from '@/hooks/useAuth'

/**
 * LoginPage — the authentication entry point.
 * Renders the brand header, optional registration success banner,
 * and the LoginForm component.
 *
 * Source: Phase 1.0.2 frontend deliverables — LoginPage.
 */
export default function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated } = useAuth()

  const registrationSuccess = (location.state as { registrationSuccess?: boolean } | null)?.registrationSuccess

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthenticated, navigate])

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#1e40af] text-white shadow-md mb-4">
            <GraduationCap className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#0f172a] mb-1">
            {t('auth.login_title')}
          </h1>
          <p className="text-sm text-[#64748b]">
            {t('auth.login_subtitle')}
          </p>
        </div>

        {/* Success message from registration */}
        {registrationSuccess && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] text-sm flex items-start gap-3"
          >
            <svg className="w-5 h-5 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <span>{t('auth.registration_success')}</span>
          </div>
        )}

        {/* Form Card */}
        <LoginForm onSuccess={() => navigate('/dashboard', { replace: true })} />

        {/* Footer Link */}
        <p className="text-center text-sm text-[#64748b] mt-6">
          {t('auth.no_account')}{' '}
          <Link
            to="/register"
            className="font-semibold text-[#1e40af] hover:text-[#1d4ed8] transition-colors"
          >
            {t('nav.register')}
          </Link>
        </p>
      </div>
    </div>
  )
}
