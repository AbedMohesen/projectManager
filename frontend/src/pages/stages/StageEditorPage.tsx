import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { AdminNav } from '@/components/layout/AdminNav'
import {
  useTeamStages,
  useUpdateStageMutation,
  useStageTemplates,
  useApplyTemplateMutation,
  useExtendDeadlineMutation,
} from '@/hooks/useStages'
import { useAuth } from '@/hooks/useAuth'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import {
  Layers,
  Calendar,
  Clock,
  Scale,
  Lock,
  Unlock,
  AlertTriangle,
  CheckCircle2,
  Edit,
  History,
  ShieldCheck,
  PlusCircle,
  ArrowRight,
  FileText,
} from 'lucide-react'
import type { Stage, StageTemplate } from '@/types/stage'
import { useCoordinatorTeams } from '@/hooks/useCoordinator'

export default function StageEditorPage() {
  const { teamId: teamIdParam } = useParams<{ teamId: string }>()
  const teamId = Number(teamIdParam)

  const { user } = useAuth()
  const roleName = user?.role?.name
  const isAdmin = roleName === 'admin'
  const isCoordinator = roleName === 'coordinator'
  const isSupervisor = roleName === 'supervisor'

  // Fetch team stages
  const { data: stages = [], isLoading: isLoadingStages } = useTeamStages(teamId)

  // Fetch team info (to verify lock status and supervisor)
  const { data: teamsList = [] } = useCoordinatorTeams()
  const team = teamsList.find((t) => t.id === teamId)

  const isTeamLocked = team?.status === 'locked'
  const isSupervisingThisTeam = team?.supervisor_id === user?.supervisor_profile_id

  // Mutations
  const updateStageMutation = useUpdateStageMutation(teamId)
  const applyTemplateMutation = useApplyTemplateMutation()
  const extendDeadlineMutation = useExtendDeadlineMutation(teamId)

  // Edit Stage Modal State
  const [editingStage, setEditingStage] = useState<Stage | null>(null)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editDueAt, setEditDueAt] = useState('')
  const [editWeight, setEditWeight] = useState<number | ''>('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  // Apply Template Modal State
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState<number | ''>('')
  const { data: templates = [] } = useStageTemplates()

  // Deadline Extension Modal State (FR-20أ, US-056)
  const [extendingStage, setExtendingStage] = useState<Stage | null>(null)
  const [newDueAt, setNewDueAt] = useState('')
  const [extensionReason, setExtensionReason] = useState('')

  // Can the user edit stages?
  // Supervisor can edit only if team is forming (FR-18ب). Coordinators/admins can always edit.
  const canEditStages = (isCoordinator || isAdmin) || (isSupervisor && isSupervisingThisTeam && !isTeamLocked)

  const handleOpenEdit = (stage: Stage) => {
    setEditingStage(stage)
    setEditName(stage.name)
    setEditDescription(stage.description || '')
    setEditDueAt(stage.due_at ? new Date(stage.due_at).toISOString().split('T')[0] : '')
    setEditWeight(stage.weight !== null && stage.weight !== undefined ? Number(stage.weight) : '')
    setActionError(null)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStage) return
    setActionError(null)

    try {
      await updateStageMutation.mutateAsync({
        stageId: editingStage.id,
        payload: {
          name: editName,
          description: editDescription || null,
          due_at: editDueAt ? new Date(editDueAt).toISOString() : undefined,
          weight: editWeight !== '' ? Number(editWeight) : null,
        },
      })

      setEditingStage(null)
      setActionSuccess('تم حفظ تعديل المرحلة بنجاح وتسجيل التعديل في سجل التدقيق (FR-18أ).')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'تعذر تعديل المرحلة.')
    }
  }

  const handleApplyTemplateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTemplateId) return
    setActionError(null)

    try {
      await applyTemplateMutation.mutateAsync({
        templateId: Number(selectedTemplateId),
        teamId,
      })

      setIsApplyModalOpen(false)
      setSelectedTemplateId('')
      setActionSuccess('تم تطبيق قالب المراحل على الفريق بنجاح.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل تطبيق القالب.')
    }
  }

  const handleExtendDeadlineSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!extendingStage || !newDueAt) return
    setActionError(null)

    try {
      await extendDeadlineMutation.mutateAsync({
        stageId: extendingStage.id,
        payload: {
          new_due_at: new Date(newDueAt).toISOString(),
          reason: extensionReason || null,
        },
      })

      setExtendingStage(null)
      setNewDueAt('')
      setExtensionReason('')
      setActionSuccess('تم تمديد الموعد النهائي للمرحلة بنجاح وتوثيقه رسمياً (FR-20أ).')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل تمديد الموعد.')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header Breadcrumb */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold mb-1">
              <Link to="/coordinator/teams" className="hover:text-blue-700 flex items-center gap-1">
                <span>إدارة الفرق</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <span>/</span>
              <span className="text-blue-700">مراحل وخط سير المشروع (FR-18)</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-6 h-6 text-blue-700" />
                مراحل وتكليفات: {team?.name || `فريق #${teamId}`}
              </h1>
              <Badge variant={isTeamLocked ? 'success' : 'info'} className="text-xs font-bold">
                {isTeamLocked ? 'فريق مقفل' : 'قيد التشكيل'}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              المشرف: {team?.supervisor?.user?.name || 'غير محدد'} • نصاب الأعضاء: {team?.active_members_count || 0} طلاب
            </p>
          </div>

          {stages.length === 0 && (
            <button
              onClick={() => setIsApplyModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-800 text-white hover:bg-blue-900 text-xs font-semibold shadow-xs transition-colors cursor-pointer self-start md:self-auto"
            >
              <PlusCircle className="w-4 h-4" />
              <span>تطبيق قالب مراحل على الفريق</span>
            </button>
          )}
        </div>

        {/* Alerts & FR-18b Notice */}
        {isTeamLocked && isSupervisor && !isCoordinator && !isAdmin && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold block text-amber-950">
                حالة القفل الأكاديمي (قاعدة FR-18ب — US-093):
              </span>
              <p className="text-amber-800 leading-relaxed">
                الفريق مقفل حالياً. وفق اللائحة الأكاديمية (FR-18ب)، <strong>يُمنع المشرف من تعديل مراحل القالب بعد قفل الفريق</strong> إلا بطلب وموافقة صريحة من منسق القسم لضمان ثبات خطة التقييم.
              </p>
            </div>
          </div>
        )}

        {!isTeamLocked && (
          <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0" />
            <span>
              الفريق قيد التشكيل: يمكنك تعديل مراحل القالب وتوزيع الأوزان لفرقه بحرية، وسيتم تسجيل أي تغيير في سجل التدقيق الرقابي (FR-18أ).
            </span>
          </div>
        )}

        {actionSuccess && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {actionError && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Stages Timeline / List */}
        <div className="space-y-4">
          {isLoadingStages ? (
            <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center">
              <div className="w-8 h-8 border-3 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500">جارٍ تحميل مراحل الفريق...</p>
            </div>
          ) : stages.length === 0 ? (
            <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">لم يتم تطبيق قالب مراحل على هذا الفريق بعد</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                يمكن للمنسق أو المشرف تطبيق أحد قوالب المراحل المعتمدة لبدء سير العمل وتحديد مواعيد التسليمات.
              </p>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsApplyModalOpen(true)}
                className="bg-blue-800 hover:bg-blue-900 text-xs"
              >
                <PlusCircle className="w-4 h-4 me-1.5" />
                تطبيق قالب مراحل الآن
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {stages.map((stage: Stage, index: number) => {
                const dueDate = new Date(stage.due_at)
                const isOverdue = dueDate.getTime() < Date.now()
                const extensionsCount = stage.deadline_extensions?.length || 0

                return (
                  <div
                    key={stage.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-blue-200 transition-all flex flex-col md:flex-row md:items-center justify-between gap-6"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                          المرحلة {index + 1}
                        </span>

                        <Badge
                          variant={stage.evaluation_type === 'numeric' ? 'info' : 'neutral'}
                          className="text-[10px]"
                        >
                          {stage.evaluation_type === 'numeric' ? 'تقييم رقمي (0-100)' : 'Pass/Fail'}
                        </Badge>

                        {stage.is_locked ? (
                          <Badge variant="neutral" className="text-[10px]">
                            <Lock className="w-3 h-3 me-1 inline" />
                            مرحلة مقفلة
                          </Badge>
                        ) : (
                          <Badge variant="success" className="text-[10px]">
                            <Unlock className="w-3 h-3 me-1 inline" />
                            مفتوحة للتسليم
                          </Badge>
                        )}

                        {extensionsCount > 0 && (
                          <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                            <History className="w-3 h-3" />
                            ممددة {extensionsCount} مرات
                          </span>
                        )}
                      </div>

                      <h3 className="text-base font-bold text-slate-900">{stage.name}</h3>
                      {stage.description && (
                        <p className="text-xs text-slate-500 leading-relaxed">{stage.description}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-4 text-xs font-mono pt-2 text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-blue-700" />
                          <span>
                            الموعد النهائي:{' '}
                            <strong className={isOverdue ? 'text-rose-600' : 'text-slate-900'}>
                              {dueDate.toLocaleDateString('ar-EG', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                              })}
                            </strong>
                          </span>
                        </div>

                        {stage.weight !== undefined && stage.weight !== null && (
                          <div className="flex items-center gap-1.5">
                            <Scale className="w-4 h-4 text-amber-600" />
                            <span>
                              الوزن الأكاديمي: <strong className="text-slate-900">{stage.weight}%</strong>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
                      {/* Submissions & Deliverables Link (Phase 1.1.2) */}
                      <Link
                        to={`/stages/${stage.id}/submissions`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-800 font-semibold text-xs transition-colors"
                        title="إيداع أو استعراض تسليمات هذه المرحلة (FR-19)"
                      >
                        <FileText className="w-3.5 h-3.5 text-blue-700" />
                        <span>التسليمات والمخرجات</span>
                      </Link>

                      {/* Coordinator Official Deadline Extension (FR-20أ, US-056) */}
                      {(isCoordinator || isAdmin) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setExtendingStage(stage)
                            setNewDueAt(new Date(stage.due_at).toISOString().split('T')[0])
                            setExtensionReason('')
                          }}
                          className="text-amber-800 border-amber-300 bg-amber-50/70 hover:bg-amber-100 text-xs font-semibold"
                        >
                          <Clock className="w-3.5 h-3.5 me-1 text-amber-700" />
                          تمديد رسمي (FR-20أ)
                        </Button>
                      )}

                      {/* Edit Stage Button */}
                      {canEditStages ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEdit(stage)}
                          className="text-blue-800 border-blue-200 hover:bg-blue-50 text-xs font-semibold"
                        >
                          <Edit className="w-3.5 h-3.5 me-1" />
                          تعديل المرحلة
                        </Button>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* ─── Modal 1: Edit Stage Modal ─────────────────────────────────────────── */}
        <Modal
          isOpen={Boolean(editingStage)}
          onClose={() => setEditingStage(null)}
          title={`تعديل ${editingStage?.name || 'المرحلة'}`}
        >
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">اسم المرحلة *</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="h-10 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">الوصف والتوجيهات</label>
              <textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                rows={3}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700 focus:bg-white resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الموعد النهائي *</label>
                <Input
                  type="date"
                  value={editDueAt}
                  onChange={(e) => setEditDueAt(e.target.value)}
                  required
                  className="h-10 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الوزن الأكاديمي %</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={editWeight}
                  onChange={(e) => setEditWeight(e.target.value ? Number(e.target.value) : '')}
                  className="h-10 text-xs"
                />
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600">
              ملاحظة: تعديلك هذا سيتم توثيقه وحفظه في سجل التدقيق الأكاديمي (Audit Log) وفق لائحة FR-18أ.
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => setEditingStage(null)}>
                إلغاء
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={updateStageMutation.isPending}
                className="bg-blue-800 hover:bg-blue-900 text-xs"
              >
                تأكيد التعديل
              </Button>
            </div>
          </form>
        </Modal>

        {/* ─── Modal 2: Apply Template Modal ─────────────────────────────────────── */}
        <Modal
          isOpen={isApplyModalOpen}
          onClose={() => setIsApplyModalOpen(false)}
          title="تطبيق قالب مراحل على الفريق"
        >
          <form onSubmit={handleApplyTemplateSubmit} className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              اختر أحد قوالب المراحل المعتمدة لكليتك أو قسمك لتوليد مراحل المشروع وتكليفاته المبدئية لهذا الفريق.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">القالب المعتمد *</label>
              <select
                value={selectedTemplateId}
                onChange={(e) => setSelectedTemplateId(e.target.value ? Number(e.target.value) : '')}
                required
                className="w-full p-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none focus:border-blue-700"
              >
                <option value="">-- اختر قالب المراحل --</option>
                {templates.map((t: StageTemplate) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.faculty?.name})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => setIsApplyModalOpen(false)}>
                إلغاء
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={applyTemplateMutation.isPending}
                className="bg-blue-800 hover:bg-blue-900 text-xs"
              >
                تطبيق القالب
              </Button>
            </div>
          </form>
        </Modal>

        {/* ─── Modal 3: Extend Deadline Modal (FR-20أ, US-056) ─────────────────────── */}
        <Modal
          isOpen={Boolean(extendingStage)}
          onClose={() => setExtendingStage(null)}
          title="تمديد الموعد النهائي رسمياً (FR-20أ)"
        >
          <form onSubmit={handleExtendDeadlineSubmit} className="space-y-4">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 leading-relaxed">
              وفق متطلب <strong>FR-20أ (US-056)</strong>: يمنح المنسق تمديداً رسمياً لمرحلة معينة.
              الموعد الجديد يصبح الموعد الرسمي، مع توثيق التمديد في سجل التمديدات وسجل التدقيق.
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">المرحلة:</label>
              <div className="text-xs font-bold text-slate-900 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                {extendingStage?.name}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">الموعد الجديد للتمديد *</label>
              <Input
                type="date"
                value={newDueAt}
                onChange={(e) => setNewDueAt(e.target.value)}
                required
                className="h-10 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                سبب ومبرر التمديد الرسمي (اختياري)
              </label>
              <textarea
                value={extensionReason}
                onChange={(e) => setExtensionReason(e.target.value)}
                placeholder="مثال: تمديد رسمي بناءً على تأخر توفير بيئة الاختبار أو ظروف طارئة..."
                rows={3}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700 focus:bg-white resize-none"
              />
            </div>

            {/* History of previous extensions */}
            {extendingStage?.deadline_extensions && extendingStage.deadline_extensions.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-700 block">سجل التمديدات السابقة:</span>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {extendingStage.deadline_extensions.map((ext) => (
                    <div
                      key={ext.id}
                      className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-[10px] flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-slate-800">
                          إلى: {new Date(ext.new_due_at).toLocaleDateString('ar-EG')}
                        </span>
                        {ext.reason && <p className="text-slate-500 mt-0.5">{ext.reason}</p>}
                      </div>
                      <span className="text-slate-400 font-mono">
                        {ext.extended_by_user?.name || 'المنسق'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => setExtendingStage(null)}>
                إلغاء
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={extendDeadlineMutation.isPending}
                className="bg-amber-800 hover:bg-amber-900 text-white text-xs font-semibold"
              >
                تأكيد التمديد الرسمي
              </Button>
            </div>
          </form>
        </Modal>
      </main>
    </div>
  )
}
