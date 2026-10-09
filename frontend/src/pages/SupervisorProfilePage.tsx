import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Edit,
  GraduationCap,
  History,
  Mail,
  Plus,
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
import { Tag } from '@/components/ui/Tag'
import {
  useAddSupervisorTag,
  useAllTags,
  useRemoveSupervisorTag,
  useSupervisor,
  useSupervisorCapacityHistory,
  useUpdateSupervisorCapacity,
  useUpdateSupervisorProfile,
} from '@/hooks/useSupervisors'
import { useAuthStore } from '@/stores/authStore'

export default function SupervisorProfilePage() {
  const { id } = useParams<{ id: string }>()
  const supervisorId = Number(id)
  const navigate = useNavigate()
  const currentUser = useAuthStore((state) => state.user)

  // Fetch Supervisor Details
  const { data: profile, isLoading, error } = useSupervisor(supervisorId)

  // Fetch Capacity History
  const { data: capacityHistories = [] } = useSupervisorCapacityHistory(supervisorId)

  // Fetch all domain tags for tag selector modal
  const { data: allTags = [] } = useAllTags()

  // Mutations
  const updateProfileMutation = useUpdateSupervisorProfile(supervisorId)
  const updateCapacityMutation = useUpdateSupervisorCapacity(supervisorId)
  const addTagMutation = useAddSupervisorTag(supervisorId)
  const removeTagMutation = useRemoveSupervisorTag(supervisorId)

  // Modals state
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false)
  const [isCapacityModalOpen, setIsCapacityModalOpen] = useState(false)
  const [isAddTagModalOpen, setIsAddTagModalOpen] = useState(false)

  // Form states
  const [editBio, setEditBio] = useState('')
  const [editIsAccepting, setEditIsAccepting] = useState(false)
  const [newCapacity, setNewCapacity] = useState<number>(10)
  const [newTagName, setNewTagName] = useState('')
  const [selectedExistingTagId, setSelectedExistingTagId] = useState<number | undefined>(undefined)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  // Permission checks
  const isOwner = currentUser?.id === profile?.user_id
  const isCoordinatorOrAdmin =
    currentUser?.role?.name === 'coordinator' || currentUser?.role?.name === 'admin'
  const canEditProfile = isOwner || isCoordinatorOrAdmin
  const canEditCapacity = isCoordinatorOrAdmin
  const canManageTags = isOwner || isCoordinatorOrAdmin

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

  // Handle Add Tag
  const handleAddTag = async () => {
    setActionError(null)
    const tagName = newTagName.trim()
    if (!tagName && !selectedExistingTagId) {
      setActionError('يرجى إدخال اسم الوسم أو اختياره من القائمة.')
      return
    }

    try {
      await addTagMutation.mutateAsync(
        selectedExistingTagId ? { tag_id: selectedExistingTagId } : { name: tagName }
      )
      setNewTagName('')
      setSelectedExistingTagId(undefined)
      setIsAddTagModalOpen(false)
      setActionSuccess('تمت إضافة الوسم إلى ملف المشرف بنجاح.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل إضافة الوسم.')
    }
  }

  // Handle Remove Tag
  const handleRemoveTag = async (tagId: number) => {
    try {
      await removeTagMutation.mutateAsync(tagId)
      setActionSuccess('تمت إزالة الوسم من الملف.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError('فشل حذف الوسم.')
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
          <Button variant="outline" onClick={() => navigate('/supervisors')}>
            <ArrowRight className="w-4 h-4 me-1.5" />
            العودة إلى دليل المشرفين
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

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20">
      {/* ─── Top Header Navigation ───────────────────────────────────────────── */}
      <div className="bg-white border-b border-slate-200 py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/supervisors')}
            className="text-slate-600 hover:text-slate-900 font-medium"
          >
            <ArrowRight className="w-4 h-4 me-1.5" />
            العودة إلى دليل المشرفين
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

            {/* Research Domains & Tags */}
            <Card className="p-6 bg-white border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-teal-600" />
                  <h3 className="text-base font-bold text-slate-800">
                    مجالات الإشراف والمحاور البحثية (Tags)
                  </h3>
                </div>

                {canManageTags && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActionError(null)
                      setIsAddTagModalOpen(true)
                    }}
                    className="text-teal-700 border-teal-200 hover:bg-teal-50 text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5 me-1" />
                    إضافة وسم
                  </Button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {profile.tags && profile.tags.length > 0 ? (
                  profile.tags.map((tag) => (
                    <Tag
                      key={tag.id}
                      variant="teal"
                      size="md"
                      removable={canManageTags}
                      onRemove={() => handleRemoveTag(tag.id)}
                    >
                      {tag.name}
                    </Tag>
                  ))
                ) : (
                  <p className="text-sm text-slate-400 italic py-2">
                    لم يتم ربط أي وسوم بحثية بملف المشرف حتى الآن.
                  </p>
                )}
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

      {/* ─── Modal 3: Add Tag Modal ───────────────────────────────────────────── */}
      <Modal
        isOpen={isAddTagModalOpen}
        onClose={() => setIsAddTagModalOpen(false)}
        title="إضافة وسم لمجالات الإشراف"
      >
        <div className="space-y-4">
          {actionError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
              {actionError}
            </div>
          )}

          {/* Option A: Select from existing platform tags */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              اختر من قائمة المجالات المتاحة
            </label>
            <select
              value={selectedExistingTagId || ''}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : undefined
                setSelectedExistingTagId(val)
                if (val) setNewTagName('')
              }}
              className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="">-- اختر مجالاً مسجلاً مسبقاً --</option>
              {allTags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
          </div>

          <div className="text-center text-xs text-slate-400 font-semibold">— أو —</div>

          {/* Option B: Enter a new tag name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              كتابة وسم جديد مخصص
            </label>
            <Input
              type="text"
              value={newTagName}
              onChange={(e) => {
                setNewTagName(e.target.value)
                if (e.target.value) setSelectedExistingTagId(undefined)
              }}
              placeholder="مثال: هندسة البيانات، النظم المدمجة..."
              className="h-11"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" onClick={() => setIsAddTagModalOpen(false)}>
              إلغاء
            </Button>
            <Button
              variant="primary"
              onClick={handleAddTag}
              loading={addTagMutation.isPending}
              className="bg-teal-700 hover:bg-teal-800"
            >
              إضافة الوسم للملف
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
