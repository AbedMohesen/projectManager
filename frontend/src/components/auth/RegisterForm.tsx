import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from '@/hooks/useAuth'
import { academicService } from '@/services/academicService'

const registerSchema = z
  .object({
    name: z.string().min(3, 'الاسم يجب أن يكون 3 أحرف على الأقل').max(255),
    university_email: z
      .string()
      .min(1, 'البريد الجامعي مطلوب')
      .email('البريد الجامعي غير صالح'),
    university_id: z
      .string()
      .min(1, 'الرقم الجامعي مطلوب')
      .max(100, 'الرقم الجامعي طويل جداً'),
    faculty_id: z.coerce.number().min(1, 'يرجى اختيار الكلية'),
    password: z.string().min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'),
    password_confirmation: z.string().min(1, 'تأكيد كلمة المرور مطلوب'),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: 'كلمة المرور وتأكيدها غير متطابقين',
    path: ['password_confirmation'],
  })

export type RegisterFormValues = z.infer<typeof registerSchema>

interface RegisterFormProps {
  onSuccess?: () => void
}

export function RegisterForm({ onSuccess }: RegisterFormProps) {
  const { t } = useTranslation()
  const { registerMutation, extractErrorMessage } = useAuth()

  const { data: faculties = [] } = useQuery({
    queryKey: ['faculties', 'active'],
    queryFn: () => academicService.getFaculties(true),
  })

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      faculty_id: 1,
    },
  })

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      await registerMutation.mutateAsync({
        name: values.name,
        university_email: values.university_email,
        university_id: values.university_id,
        faculty_id: values.faculty_id,
        password: values.password,
        password_confirmation: values.password_confirmation,
      })
      onSuccess?.()
    } catch (error) {
      const message = extractErrorMessage(error)
      setError('university_id', { message })
    }
  }

  return (
    <div className="bg-white rounded-xl border border-[#e2e8f0] shadow-[0_1px_3px_0_rgb(0_0_0/0.08)] p-8">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        <Input
          id="name"
          type="text"
          label={t('auth.full_name')}
          placeholder={t('auth.full_name_placeholder')}
          autoComplete="name"
          required
          error={errors.name?.message}
          {...register('name')}
        />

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

        <Input
          id="university_id"
          type="text"
          label={t('auth.university_id')}
          placeholder={t('auth.university_id_placeholder')}
          required
          error={errors.university_id?.message}
          helperText="الرقم الجامعي المكوّن من 9 أرقام كما هو في بطاقتك الجامعية"
          {...register('university_id')}
        />

        {/* Faculty selection — dynamically loaded from API */}
        <div>
          <label
            htmlFor="faculty_id"
            className="block text-sm font-semibold text-[#0f172a] mb-1"
          >
            {t('auth.faculty')}
            <span className="text-[#b91c1c] ms-0.5">*</span>
          </label>
          <select
            id="faculty_id"
            {...register('faculty_id')}
            className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.code})
              </option>
            ))}
          </select>
          {errors.faculty_id?.message && (
            <p className="mt-1 text-xs text-rose-600">{errors.faculty_id.message}</p>
          )}
        </div>

        <Input
          id="password"
          type="password"
          label={t('auth.password')}
          placeholder={t('auth.password_placeholder')}
          autoComplete="new-password"
          required
          error={errors.password?.message}
          {...register('password')}
        />

        <Input
          id="password_confirmation"
          type="password"
          label={t('auth.password_confirmation')}
          placeholder={t('auth.password_confirmation_placeholder')}
          autoComplete="new-password"
          required
          error={errors.password_confirmation?.message}
          {...register('password_confirmation')}
        />

        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={registerMutation.isPending}
          loadingText={t('auth.registering')}
          className="w-full mt-1"
        >
          {t('auth.register_button')}
        </Button>
      </form>
    </div>
  )
}
