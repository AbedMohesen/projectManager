import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle,
  CheckCircle2,
  Clock,
  Edit,
  GraduationCap,
  History,
  Mail,
  Settings,
  Shield,
  User as UserIcon,
  Users,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { AdminNav } from '@/components/layout/AdminNav'
import { AlternativesModal } from '@/components/supervisors/AlternativesModal'
import {
  useSupervisor,
  useSupervisorCapacityHistory,
  useUpdateSupervisorCapacity,
  useUpdateSupervisorProfile,
} from '@/hooks/useSupervisors'
import {
  useMyRegistration,
  useRegisterSupervisor,
  useCancelRegistration,
  useJoinWaitlist,
} from '@/hooks/useRegistration'
import { useAuthStore } from '@/stores/authStore'
import type { SupervisorProfile } from '@/types/supervisor'

export default function SupervisorProfilePage() {
  const { id } = useParams<{ id: string }>()
  const supervisorId = Number(id)
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.user)

  // Fetch Supervisor Details
  const { data: profile, isLoading, error } = useSupervisor(supervisorId)

  // Fetch Capacity History
  const { data: capacityHistories = [] } = useSupervisorCapacityHistory(supervisorId)

  // Mutations
  const updateProfileMutation = useUpdateSupervisorProfile(supervisorId)
  const updateCapacityMutation = useUpdateSupervisorCapacity(supervisorId)

  // Modals state
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)
  const [isCapacityModalOpen, setIsCapacityModalOpen] = useState(false)

  // Form states
  const [editBio, setEditBio] = useState('')
  const [editIsAccepting, setEditIsAccepting] = useState(false)
  const [newCapacity, setNewCapacity] = useState<number>(10)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  // Registration data & mutations (for students)
  const isStudent = currentUser?.role?.name === 'student'
  const { data: myRegistration } = useMyRegistration()
  const registerMutation = useRegisterSupervisor()
  const cancelMutation = useCancelRegistration()
  const joinWaitlistMutation = useJoinWaitlist()

  // Registration modal states
  const [isAlternativesOpen, setIsAlternativesOpen] = useState(false)
  const [alternativesList, setAlternativesList] = useState<SupervisorProfile[]>([])
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false)

  const isRegisteredWithThisSupervisor =
    myRegistration?.supervisor_id === supervisorId && myRegistration?.status === 'active'

  // Handle register with supervisor (or alternative)
  const handleRegister = async (targetId: number = supervisorId) => {
    setActionError(null)
    try {
      await registerMutation.mutateAsync({ supervisor_id: targetId })
      setIsAlternativesOpen(false)
      setActionSuccess('تم تسجيلك لدى المشرف الأكاديمي بنجاح!')
      setTimeout(() => setActionSuccess(null), 5000)
    } catch (err: any) {
      if (err.response?.data?.code === 'CAPACITY_FULL') {
        setAlternativesList(err.response.data.alternatives || [])
        setIsAlternativesOpen(true)
      } else {
        setActionError(err.response?.data?.message || 'فشل إتمام التسجيل.')
      }
    }
  }

  // Handle cancel registration
  const handleCancelRegistration = async () => {
    setActionError(null)
    try {
      await cancelMutation.mutateAsync()
      setIsCancelConfirmOpen(false)
      setActionSuccess('تم إلغاء التسجيل لدى المشرف بنجاح.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل إلغاء التسجيل.')
    }
  }

  // Handle join waitlist
  const handleJoinWaitlist = async () => {
    setActionError(null)
    try {
      await joinWaitlistMutation.mutateAsync({ supervisorId })
      setIsAlternativesOpen(false)
      setActionSuccess('تمت إضافتك إلى قائمة الانتظار لدى المشرف بنجاح.')
      setTimeout(() => setActionSuccess(null), 5000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل الانضمام لقائمة الانتظار.')
    }
  }

  // Permission checks
  const isOwner = currentUser?.id === profile?.user_id
  const isCoordinatorOrAdmin =
    currentUser?.role?.name === 'coordinator' || currentUser?.role?.name === 'admin'
  const canEditProfile = isOwner || isCoordinatorOrAdmin
  const canEditCapacity = isCoordinatorOrAdmin

  // Open Edit Profile modal with current values
  const handleOpenEditProfile = () => {
    if (!profile) return
    setEditBio(profile.bio || '')
    setEditIsAccepting(profile.is_accepting_registrations)
    setActionError(null)
    setIsEditProfileOpen(true)
  }

  const handleSaveProfile = async () => {
    setActionError(null)
    try {
      await updateProfileMutation.mutateAsync({
        bio: editBio,
        is_accepting_registrations: editIsAccepting,
      })
      setIsEditProfileOpen(false)
      setActionSuccess('تم تحديث بيانات الملف الشخصي بنجاح.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل تحديث الملف الشخصي.')
    }
  }

  // Open Capacity Modal
  const handleOpenCapacityModal = () => {
    if (!profile) return
    setNewCapacity(profile.capacity)
    setActionError(null)
    setIsCapacityModalOpen(true)
  }

  const handleSaveCapacity = async () => {
    setActionError(null)
    try {
      await updateCapacityMutation.mutateAsync({
        capacity: newCapacity,
      })
      setIsCapacityModalOpen(false)
      setActionSuccess('تم تعديل الطاقة الاستيعابية وحفظ التغيير في سجل التدقيق.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل تعديل السعة الاستيعابية.')
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-800 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">جارٍ تحميل الملف الأكاديمي للمشرف...</p>
        </div>
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center max-w-md shadow-sm">
          <Shield className="w-12 h-12 text-rose-600 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-800 mb-1">تعذر العثور على المشرف</h2>
          <p className="text-sm text-slate-500 mb-6">الملف المطلوب غير موجود أو تم حذفه.</p>
          <Button
            variant="outline"
            onClick={() => navigate(currentUser?.role?.name === 'supervisor' ? '/dashboard' : '/supervisors')}
          >
            <ArrowRight className="w-4 h-4 me-1.5" />
            {currentUser?.role?.name === 'supervisor' ? 'العودة إلى لوحة التحكم' : 'العودة إلى دليل المشرفين'}
          </Button>
        </div>
      </div>
    )
  }

  const user = profile.user

  const displayName = user?.name
    ? user.name.replace(/\s*\([^)]*\)/g, '').trim()
    : 'مشرف أكاديمي'

  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((n: string) => n[0])
    .join('') || 'مش'

  const isSupervisorRole = currentUser?.role?.name === 'supervisor'

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20">
      <AdminNav />

      {/* ─── Top Header Navigation ───────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(isSupervisorRole ? '/dashboard' : '/supervisors')}
            className="text-slate-600 hover:text-slate-900 font-medium"
          >
            <ArrowRight className="w-4 h-4 me-1.5" />
            {isSupervisorRole ? 'العودة إلى لوحة التحكم' : 'العودة إلى دليل المشرفين'}
          </Button>

          <div className="flex items-center gap-2">
            {canEditCapacity && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenCapacityModal}
                className="text-blue-800 border-blue-200 hover:bg-blue-50 font-semibold"
              >
                <Settings className="w-4 h-4 me-1.5" />
                تعديل السعة الاستيعابية
              </Button>
            )}

            {canEditProfile && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleOpenEditProfile}
                className="bg-blue-800 hover:bg-blue-900 font-semibold"
              >
                <Edit className="w-4 h-4 me-1.5" />
                تعديل الملف الشخصي
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ─── Feedback Alerts ─────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
        {actionSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-center gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* ─── Main Details Left Column (8 cols) ────────────────────────────── */}
          <div className="lg:col-span-8 space-y-6">
            {/* Primary Profile Card */}
            <Card className="p-8 bg-white border-slate-200 shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-6 border-b border-slate-100">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-700 to-blue-950 text-white flex items-center justify-center font-bold text-2xl shadow-md shrink-0">
                  {initials}
                </div>

                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-black text-slate-900">{displayName}</h1>
                    <Badge
                      variant={profile.is_accepting_registrations ? 'success' : 'danger'}
                      dot
                      className="text-xs font-semibold"
                    >
                      {profile.is_accepting_registrations ? 'يقبل التسجيل حالياً' : 'التسجيل مغلق'}
                    </Badge>
                  </div>

                  <p className="text-sm text-slate-600 font-medium flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-700" />
                    {user?.department?.name || 'قسم هندسة وتكنولوجيا المعلومات'} •{' '}
                    {user?.faculty?.name || 'كلية تكنولوجيا المعلومات'}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-mono pt-1">
                    {user?.university_id && (
                      <span className="flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                        الرقم الوظيفي: {user.university_id}
                      </span>
                    )}
                    {user?.university_email && (
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        {user.university_email}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Bio Section */}
              <div className="pt-6">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-2 flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-blue-700" />
                  النبذة التعريفية والاهتمامات الأكاديمية
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed bg-slate-50/70 p-4 rounded-xl border border-slate-100">
                  {profile.bio || 'لم يقم المشرف بإضافة نبذة تعريفية بعد.'}
                </p>
              </div>
            </Card>


            {/* Capacity Audit History Timeline */}
            <Card className="p-6 bg-white border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
                <History className="w-5 h-5 text-blue-700" />
                <h3 className="text-base font-bold text-slate-800">
                  سجل التعديلات والتدقيق على الطاقة الاستيعابية
                </h3>
              </div>

              {capacityHistories.length > 0 ? (
                <div className="space-y-3">
                  {capacityHistories.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-semibold text-slate-800">
                            {item.old_capacity === null ? (
                              <span>تم تحديد السعة الأولية: <strong className="text-blue-700 font-mono">{item.new_capacity} طلاب</strong></span>
                            ) : (
                              <span>
                                تم تعديل السعة من <span className="font-mono">{item.old_capacity}</span> إلى{' '}
                                <strong className="text-blue-700 font-mono">{item.new_capacity} طلاب</strong>
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500 text-[11px] mt-0.5">
                            المسؤول: {item.changed_by_user?.name || `مستخدم #${item.changed_by}`}
                          </div>
                        </div>
                      </div>

                      <div className="text-slate-400 text-start font-mono text-[11px] flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(item.created_at).toLocaleDateString('ar-EG', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic py-2">لا توجد سجلات تعديل سابقة.</p>
              )}
            </Card>
          </div>

          {/* ─── Right Column Sidebar (4 cols) ────────────────────────────────── */}
          <div className="lg:col-span-4 space-y-6">
            {/* Capacity Snapshot Card */}
            <Card className="p-6 bg-white border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-blue-700" />
                <h3 className="text-base font-bold text-slate-800">الطاقة الاستيعابية</h3>
              </div>

              <div className="text-center py-6 bg-blue-50/50 rounded-xl border border-blue-100/60 mb-4">
                <div className="text-4xl font-black text-blue-900 font-mono">{profile.capacity}</div>
                <div className="text-xs font-semibold text-blue-700 mt-1">طالباً كحد أقصى</div>
              </div>

              <div className="space-y-3 text-xs text-slate-600">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span>حالة قبول التسجيل:</span>
                  <Badge variant={profile.is_accepting_registrations ? 'success' : 'danger'}>
                    {profile.is_accepting_registrations ? 'مفتوح للطلاب' : 'مغلق'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span>تاريخ اعتماد الملف:</span>
                  <span className="font-mono text-slate-500">
                    {new Date(profile.created_at).toLocaleDateString('ar-EG')}
                  </span>
                </div>
              </div>

              {canEditCapacity && (
                <Button
                  variant="outline"
                  className="w-full mt-4 text-xs font-semibold text-blue-800 border-blue-200 hover:bg-blue-50"
                  onClick={handleOpenCapacityModal}
                >
                  <Settings className="w-3.5 h-3.5 me-1.5" />
                  تعديل سعة المشرف
                </Button>
              )}
            </Card>

            {/* Student Registration Action Card (Phase 1.0.5) */}
            {isStudent && (
              <Card className="p-6 bg-white border-blue-200 shadow-sm border-2">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle className="w-5 h-5 text-blue-700" />
                  <h3 className="text-base font-bold text-slate-900">تسجيل مشروع التخرج</h3>
                </div>

                {isRegisteredWithThisSupervisor ? (
                  <div className="space-y-4">
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs">
                      <div className="font-bold flex items-center gap-1.5 mb-1 text-sm">
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        أنت مسجل حالياً لدى هذا المشرف
                      </div>
                      <p className="text-emerald-700">
                        تاريخ الاعتماد:{' '}
                        {new Date(myRegistration!.registered_at).toLocaleDateString('ar-EG', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      className="w-full text-xs text-rose-600 border-rose-200 hover:bg-rose-50 font-semibold"
                      onClick={() => setIsCancelConfirmOpen(true)}
                    >
                      إلغاء التسجيل لدى هذا المشرف
                    </Button>
                  </div>
                ) : myRegistration ? (
                  <div className="space-y-3">
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs">
                      <div className="font-bold mb-1">أنت مسجل بالفعل لدى مشرف آخر</div>
                      <p className="text-amber-700">
                        مشرفك الحالي هو:{' '}
                        <strong>{myRegistration.supervisor?.user?.name || 'مشرف معتمد'}</strong>. للانتقال
                        إلى هذا المشرف، يجب أولاً إلغاء تسجيلك الحالي.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {profile.is_accepting_registrations
                        ? 'يمكنك التقدم للتسجيل مباشرة لدى المشرف ما دامت هناك مقاعد شاغرة وفترة التسجيل مفتوحة.'
                        : 'عذراً، هذا المشرف لا يقبل طلبات تسجيل جديدة حالياً.'}
                    </p>

                    <Button
                      variant="primary"
                      className="w-full bg-blue-800 hover:bg-blue-900 font-bold text-sm shadow-sm py-2.5"
                      disabled={!profile.is_accepting_registrations || registerMutation.isPending}
                      loading={registerMutation.isPending}
                      onClick={() => handleRegister(supervisorId)}
                    >
                      <CheckCircle className="w-4 h-4 me-1.5" />
                      التسجيل لدى هذا المشرف الآن
                    </Button>
                  </div>
                )}
              </Card>
            )}

            {/* Academic Policy Reminder Card */}
            <Card className="p-5 bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-xl shadow-sm">
              <div className="flex items-center gap-2 mb-2 text-teal-300 text-xs font-bold uppercase tracking-wider">
                <Shield className="w-4 h-4" />
                <span>ضوابط الإشراف الأكاديمي</span>
              </div>
              <p className="text-xs text-blue-100/80 leading-relaxed">
                تخضع سعة الإشراف لقواعد مجلس الكلية والأقسام الأكاديمية (BR-02). يتم احتساب مقاعد الطلاب وفق مضاعفات أحجام الفرق المقررة في الفصل الدراسي.
              </p>
            </Card>
          </div>
        </div>
      </div>

      {/* ─── Modal 1: Edit Profile (Bio & Acceptance) ─────────────────────────── */}
      <Modal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        title="تعديل الملف الشخصي للمشرف"
      >
        <div className="space-y-4">
          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
              {actionError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              النبذة التعريفية والاهتمامات
            </label>
            <textarea
              rows={4}
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="اكتب نبذة مختصرة عن أبحاثك ومجالات اهتمامك لمساعدة الطلاب..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:bg-white"
            />
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={editIsAccepting}
                onChange={(e) => setEditIsAccepting(e.target.checked)}
                className="w-5 h-5 text-blue-800 rounded border-slate-300 focus:ring-blue-700"
              />
              <div>
                <div className="text-sm font-bold text-slate-800">قبول تسجيل الطلاب في المشاريع</div>
                <div className="text-xs text-slate-500">
                  عند إلغاء التفعيل، لن يظهر زر التسجيل للطلاب لدى ملفك الأكاديمي.
                </div>
              </div>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" onClick={() => setIsEditProfileOpen(false)}>
              إلغاء
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveProfile}
              loading={updateProfileMutation.isPending}
            >
              حفظ التعديلات
            </Button>
          </div>
        </div>
      </Modal>

      {/* ─── Modal 2: Adjust Capacity (Coordinator/Admin only) ────────────────── */}
      <Modal
        isOpen={isCapacityModalOpen}
        onClose={() => setIsCapacityModalOpen(false)}
        title="تعديل الطاقة الاستيعابية للمشرف"
      >
        <div className="space-y-4">
          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
              {actionError}
            </div>
          )}

          <div className="p-3.5 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-800 leading-relaxed">
            وفق قواعد النظام (FR-07)، يتم تسجيل هذا التعديل في سجل تدقيق التغييرات (Audit History) مع توثيق اسم المسؤول والتاريخ بدقة.
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              السعة الاستيعابية الجديدة (عدد الطلاب)
            </label>
            <Input
              type="number"
              min={1}
              max={100}
              value={newCapacity}
              onChange={(e) => setNewCapacity(Number(e.target.value))}
              className="h-11 font-mono text-base"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" onClick={() => setIsCapacityModalOpen(false)}>
              إلغاء
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveCapacity}
              loading={updateCapacityMutation.isPending}
            >
              تأكيد وتحديث السعة
            </Button>
          </div>
        </div>
      </Modal>

      {/* ─── Modal 3: Alternatives Modal (when capacity full) ──────────────── */}
      <AlternativesModal
        isOpen={isAlternativesOpen}
        onClose={() => setIsAlternativesOpen(false)}
        supervisorName={displayName}
        supervisorId={supervisorId}
        alternatives={alternativesList}
        onSelectAlternative={(altId) => handleRegister(altId)}
        onJoinWaitlist={handleJoinWaitlist}
        isSubmitting={registerMutation.isPending || joinWaitlistMutation.isPending}
      />

      {/* ─── Modal 4: Cancel Registration Confirmation ────────────────────────── */}
      <Modal
        isOpen={isCancelConfirmOpen}
        onClose={() => setIsCancelConfirmOpen(false)}
        title="تأكيد إلغاء التسجيل"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            هل أنت متأكد من رغبتك في إلغاء تسجيلك لدى المشرف <strong>{displayName}</strong>؟
            عند الإلغاء، سيصبح المقعد شاغراً لطلاب آخرين، وستحتاج إلى اختيار مشرف جديد.
          </p>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button variant="ghost" onClick={() => setIsCancelConfirmOpen(false)}>
              تراجع
            </Button>
            <Button
              variant="outline"
              onClick={handleCancelRegistration}
              loading={cancelMutation.isPending}
              className="text-rose-600 border-rose-300 hover:bg-rose-50 font-semibold"
            >
              نعم، إلغاء التسجيل
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
