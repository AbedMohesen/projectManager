import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { GraduationCap } from 'lucide-react'
import { RegisterForm } from '@/components/auth/RegisterForm'

/**
 * RegisterPage — student self-registration page.
 * Only students with a pre-approved university ID can register.
 * Renders the brand header, pre-approval info banner, and the RegisterForm.
 *
 * Source: Phase 1.0.2 frontend deliverables — RegisterPage, FR-03, FR-04أ.
 */
export default function RegisterPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-[#1e40af] text-white shadow-md mb-4">
            <GraduationCap className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#0f172a] mb-1">
            {t('auth.register_title')}
          </h1>
          <p className="text-sm text-[#64748b]">
            {t('auth.register_subtitle')}
          </p>
        </div>

        {/* Info Banner */}
        <div className="mb-6 p-4 rounded-lg bg-[#f0f9ff] border border-[#bae6fd] text-[#0369a1] text-sm flex items-start gap-3">
          <svg className="w-5 h-5 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 000 16zm-7-4a1 1 0 11-2 0 1 1 0 012 0zm-1 1a1 1 0 00-1 1v3a1 1 0 102 0v-3a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>
            يجب أن يكون رقمك الجامعي مُدرجاً في قائمة مشاريع التخرج المعتمدة من الكلية. إن لم تجد رقمك، يرجى التواصل مع منسق الكلية.
          </span>
        </div>

        {/* Form Card */}
        <RegisterForm onSuccess={() => navigate('/login', { state: { registrationSuccess: true } })} />

        {/* Footer Link */}
        <p className="text-center text-sm text-[#64748b] mt-6">
          {t('auth.have_account')}{' '}
          <Link
            to="/login"
            className="font-semibold text-[#1e40af] hover:text-[#1d4ed8] transition-colors"
          >
            {t('nav.login')}
          </Link>
        </p>
      </div>
    </div>
  )
}
