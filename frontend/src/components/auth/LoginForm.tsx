import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'

const loginSchema = z.object({
  university_email: z
    .string()
    .min(1, 'البريد الجامعي مطلوب')
    .email('البريد الجامعي غير صالح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
})

export type LoginFormValues = z.infer<typeof loginSchema>

interface LoginFormProps {
  onSuccess?: () => void
}

export function LoginForm({ onSuccess }: LoginFormProps) {
  const { t } = useTranslation()
  const { loginMutation, extractErrorMessage } = useAuth()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await loginMutation.mutateAsync(values)
      onSuccess?.()
    } catch (error) {
      const message = extractErrorMessage(error)
      setError('university_email', { message })
    }
  }

  return (
    <div className="bg-white rounded-xl border border-[#e2e8f0] shadow-[0_1px_3px_0_rgb(0_0_0/0.08)] p-8">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <Input
          id="university_email"
          type="email"
          label={t('auth.university_email')}
          placeholder={t('auth.university_email_placeholder')}
          autoComplete="email"
          required
          error={errors.university_email?.message}
          {...register('university_email')}
        />

        <div className="flex flex-col gap-1">
          <Input
            id="password"
            type="password"
            label={t('auth.password')}
            placeholder={t('auth.password_placeholder')}
            autoComplete="current-password"
            required
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="flex justify-end mt-1">
            <Link
              to="/forgot-password"
              className="text-xs text-[#1e40af] hover:text-[#1d4ed8] transition-colors"
            >
              {t('auth.forgot_password')}
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={loginMutation.isPending}
          loadingText={t('auth.logging_in')}
          className="w-full mt-1"
        >
          {t('auth.login_button')}
        </Button>
      </form>
    </div>
  )
}
