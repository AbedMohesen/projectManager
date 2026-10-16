import { useState } from 'react'
import { AdminNav } from '@/components/layout/AdminNav'
import {
  useStageTemplates,
  useCreateStageTemplateMutation,
  useDeleteStageTemplateMutation,
} from '@/hooks/useStages'
import { useFaculties, useDepartments, useAcademicTerms } from '@/hooks/useAcademic'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import {
  Layers,
  PlusCircle,
  Trash2,
  Calendar,
  Building2,
  AlertCircle,
  CheckCircle2,
  Search,
  Scale,
  Clock,
  Plus,
} from 'lucide-react'
import type { StageBlueprintItem, StageTemplate } from '@/types/stage'
import type { Faculty, Department, AcademicTerm } from '@/types/academic'

export default function StageTemplatesPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedFacultyId, setSelectedFacultyId] = useState<number | ''>('')
  const [selectedTermId, setSelectedTermId] = useState<number | ''>('')

  // Create Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [facultyId, setFacultyId] = useState<number | ''>('')
  const [departmentId, setDepartmentId] = useState<number | ''>('')
  const [academicTermId, setAcademicTermId] = useState<number | ''>('')
  const [evaluationType, setEvaluationType] = useState<'pass_fail' | 'numeric'>('numeric')
  const [stagesData, setStagesData] = useState<StageBlueprintItem[]>([
    {
      name: 'المرحلة 1: وثيقة المتطلبات والمخططات المعمارية',
      description: 'تسليم وثيقة SRS ومخططات النظام.',
      relative_days: 30,
      weight: 30,
      evaluation_type: 'numeric',
    },
    {
      name: 'المرحلة 2: النموذج الأولي والتنفيذ الجزئي',
      description: 'تسليم أول إصدار تجريبي قابل للتشغيل.',
      relative_days: 60,
      weight: 35,
      evaluation_type: 'numeric',
    },
    {
      name: 'المرحلة 3: التسليم النهائي والتقرير الشامل',
      description: 'تسليم كود المشروع، الدليل التقني، وعرض التخرج.',
      relative_days: 90,
      weight: 35,
      evaluation_type: 'numeric',
    },
  ])

  // View Blueprint Modal
  const [viewingTemplate, setViewingTemplate] = useState<StageTemplate | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<StageTemplate | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  // Queries
  const { data: templates = [], isLoading } = useStageTemplates({
    faculty_id: selectedFacultyId ? Number(selectedFacultyId) : undefined,
    academic_term_id: selectedTermId ? Number(selectedTermId) : undefined,
    search: searchTerm || undefined,
  })

  const { data: faculties = [] } = useFaculties()
  const { data: departments = [] } = useDepartments(facultyId ? Number(facultyId) : undefined)
  const { data: academicTerms = [] } = useAcademicTerms()

  const createMutation = useCreateStageTemplateMutation()
  const deleteMutation = useDeleteStageTemplateMutation()

  const handleAddBlueprintItem = () => {
    setStagesData((prev) => [
      ...prev,
      {
        name: `المرحلة ${prev.length + 1}: مرحلة جديدة`,
        description: '',
        relative_days: 30 * (prev.length + 1),
        weight: evaluationType === 'numeric' ? 20 : null,
        evaluation_type: evaluationType,
      },
    ])
  }

  const handleRemoveBlueprintItem = (index: number) => {
    setStagesData((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleUpdateBlueprintItem = (index: number, field: keyof StageBlueprintItem, value: any) => {
    setStagesData((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    )
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionError(null)

    if (!name || !facultyId || !academicTermId) {
      setActionError('يرجى ملء جميع الحقول الإلزامية.')
      return
    }

    try {
      await createMutation.mutateAsync({
        name,
        faculty_id: Number(facultyId),
        department_id: departmentId ? Number(departmentId) : null,
        academic_term_id: Number(academicTermId),
        evaluation_type: evaluationType,
        is_active: true,
        stages_data: stagesData,
      })

      setIsCreateModalOpen(false)
      setName('')
      setFacultyId('')
      setDepartmentId('')
      setAcademicTermId('')
      setActionSuccess('تم إنشاء قالب المراحل بنجاح.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل إنشاء قالب المراحل.')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    setActionError(null)

    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      setDeleteTarget(null)
      setActionSuccess('تم حذف القالب بنجاح.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'تعذر حذف القالب.')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold mb-1">
              <span>المرحلة 1.1.1</span>
              <span>/</span>
              <span className="text-blue-700">قوالب المراحل الأكاديمية</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-6 h-6 text-blue-700" />
              قوالب مراحل مشاريع التخرج (FR-18)
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              إعداد نماذج المراحل، المواعيد النسبية، وأوزان التقييم على مستوى الكلية أو القسم
            </p>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-800 text-white hover:bg-blue-900 text-xs font-semibold shadow-xs transition-colors cursor-pointer self-start md:self-auto"
          >
            <PlusCircle className="w-4 h-4" />
            <span>إنشاء قالب مراحل جديد</span>
          </button>
        </div>

        {/* Alerts */}
        {actionSuccess && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {actionError && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <select
              value={selectedFacultyId}
              onChange={(e) => setSelectedFacultyId(e.target.value ? Number(e.target.value) : '')}
              className="p-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white text-slate-800 focus:outline-none"
            >
              <option value="">جميع الكليات</option>
              {faculties.map((f: Faculty) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>

            <select
              value={selectedTermId}
              onChange={(e) => setSelectedTermId(e.target.value ? Number(e.target.value) : '')}
              className="p-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white text-slate-800 focus:outline-none"
            >
              <option value="">جميع الفصول الدراسية</option>
              {academicTerms.map((t: AcademicTerm) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute start-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="بحث باسم القالب..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full ps-9 pe-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700 focus:bg-white"
            />
          </div>
        </div>

        {/* Templates Grid */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center">
              <div className="w-8 h-8 border-3 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500">جارٍ تحميل قوالب المراحل...</p>
            </div>
          ) : templates.length === 0 ? (
            <div className="p-12 bg-white rounded-2xl border border-slate-200 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">لا توجد قوالب مراحل</h3>
              <p className="text-xs text-slate-500 mt-1">ابدأ بإنشاء قالب للمراحل وتحديد المواعيد والأوزان.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {templates.map((tpl) => {
                const stagesCount = tpl.stages_data?.length || 0

                return (
                  <div
                    key={tpl.id}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:border-blue-300 hover:shadow-sm transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={tpl.evaluation_type === 'numeric' ? 'info' : 'neutral'}
                          className="text-[10px] font-semibold"
                        >
                          {tpl.evaluation_type === 'numeric' ? 'تقييم رقمي (0-100)' : 'اجتياز / إخفاق (Pass/Fail)'}
                        </Badge>

                        <Badge variant={tpl.is_active ? 'success' : 'neutral'} className="text-[10px]">
                          {tpl.is_active ? 'نشط' : 'معطل'}
                        </Badge>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-slate-900">{tpl.name}</h3>
                        <div className="flex flex-col gap-1 mt-2 text-xs text-slate-500">
                          <span className="flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-blue-600" />
                            {tpl.faculty?.name}
                            {tpl.department ? ` - ${tpl.department.name}` : ' (عام للكلية)'}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {tpl.academic_term?.name}
                          </span>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-600 font-medium">عدد المراحل المحددة:</span>
                        <span className="font-bold text-blue-800 font-mono">{stagesCount} مراحل</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-5">
                      <button
                        onClick={() => setViewingTemplate(tpl)}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                      >
                        عرض تفاصيل المراحل
                      </button>

                      <button
                        onClick={() => setDeleteTarget(tpl)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                        title="حذف القالب"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* ─── Modal 1: Create Template Modal ────────────────────────────────────── */}
        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          title="إنشاء قالب مراحل مشروع التخرج"
        >
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">اسم القالب *</label>
              <Input
                placeholder="مثال: قالب مشروع التخرج 1 - قسم هندسة البرمجيات"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="h-10 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الكلية *</label>
                <select
                  value={facultyId}
                  onChange={(e) => {
                    setFacultyId(e.target.value ? Number(e.target.value) : '')
                    setDepartmentId('')
                  }}
                  required
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none focus:border-blue-700"
                >
                  <option value="">-- اختر الكلية --</option>
                  {faculties.map((f: Faculty) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">القسم (اختياري)</label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none focus:border-blue-700"
                >
                  <option value="">عام لكافة أقسام الكلية</option>
                  {departments.map((d: Department) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الفصل الأكاديمي *</label>
                <select
                  value={academicTermId}
                  onChange={(e) => setAcademicTermId(e.target.value ? Number(e.target.value) : '')}
                  required
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none focus:border-blue-700"
                >
                  <option value="">-- اختر الفصل الدراسي --</option>
                  {academicTerms.map((t: AcademicTerm) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">نوع التقييم (FR-25) *</label>
                <select
                  value={evaluationType}
                  onChange={(e) => setEvaluationType(e.target.value as 'pass_fail' | 'numeric')}
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs bg-white text-slate-800 focus:outline-none focus:border-blue-700"
                >
                  <option value="numeric">رقمي 0 - 100 (مشروع 2)</option>
                  <option value="pass_fail">اجتياز / إخفاق Pass/Fail (مشروع 1)</option>
                </select>
              </div>
            </div>

            {/* Stages Blueprint Section */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">مراحل التسليم في القالب</h4>
                  <p className="text-[11px] text-slate-500">
                    حدد المواعيد النسبية بعد بدء الدورة والأوزان (FR-25ج)
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddBlueprintItem}
                  className="text-xs text-blue-700 border-blue-200 hover:bg-blue-50"
                >
                  <Plus className="w-3.5 h-3.5 me-1" />
                  إضافة مرحلة
                </Button>
              </div>

              <div className="space-y-3 max-h-60 overflow-y-auto pe-1">
                {stagesData.map((stage, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        placeholder="اسم المرحلة..."
                        value={stage.name}
                        onChange={(e) => handleUpdateBlueprintItem(idx, 'name', e.target.value)}
                        className="flex-1 p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveBlueprintItem(idx)}
                        className="text-rose-500 hover:text-rose-700 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-[10px] text-slate-500 block mb-0.5">
                          الموعد النسبي (أيام من البداية):
                        </span>
                        <input
                          type="number"
                          value={stage.relative_days || 30}
                          onChange={(e) =>
                            handleUpdateBlueprintItem(idx, 'relative_days', Number(e.target.value))
                          }
                          className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                        />
                      </div>

                      {evaluationType === 'numeric' && (
                        <div>
                          <span className="text-[10px] text-slate-500 block mb-0.5">الوزن %:</span>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={stage.weight ?? ''}
                            onChange={(e) =>
                              handleUpdateBlueprintItem(idx, 'weight', Number(e.target.value))
                            }
                            className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => setIsCreateModalOpen(false)}>
                إلغاء
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={createMutation.isPending}
                className="bg-blue-800 hover:bg-blue-900 text-xs"
              >
                تأكيد إنشاء القالب
              </Button>
            </div>
          </form>
        </Modal>

        {/* ─── Modal 2: View Template Details ─────────────────────────────────────── */}
        <Modal
          isOpen={Boolean(viewingTemplate)}
          onClose={() => setViewingTemplate(null)}
          title={viewingTemplate?.name || 'تفاصيل قالب المراحل'}
        >
          {viewingTemplate && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-slate-100 text-xs">
                <Badge variant={viewingTemplate.evaluation_type === 'numeric' ? 'info' : 'neutral'}>
                  {viewingTemplate.evaluation_type === 'numeric' ? 'تقييم رقمي (0-100)' : 'Pass/Fail'}
                </Badge>
                <span className="text-slate-500">
                  {viewingTemplate.faculty?.name}
                  {viewingTemplate.department ? ` - ${viewingTemplate.department.name}` : ''}
                </span>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-800 mb-2">مراحل القالب المحددة:</h4>
                <div className="space-y-2">
                  {viewingTemplate.stages_data?.map((stg, i) => (
                    <div
                      key={i}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex items-center justify-between"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{stg.name}</div>
                        {stg.description && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{stg.description}</div>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-start font-mono text-xs">
                        <span className="flex items-center gap-1 text-slate-600">
                          <Clock className="w-3.5 h-3.5 text-blue-600" />
                          +{stg.relative_days || 30} يوم
                        </span>
                        {stg.weight !== undefined && stg.weight !== null && (
                          <span className="flex items-center gap-1 font-bold text-slate-800">
                            <Scale className="w-3.5 h-3.5 text-amber-600" />
                            {stg.weight}%
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <Button variant="ghost" onClick={() => setViewingTemplate(null)}>
                  إغلاق
                </Button>
              </div>
            </div>
          )}
        </Modal>

        {/* ─── Modal 3: Confirm Delete ────────────────────────────────────────────── */}
        <Modal
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          title="تأكيد حذف القالب"
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              هل أنت متأكد من رغبتك في حذف قالب <strong>{deleteTarget?.name}</strong>؟
              لا يمكن حذف القالب إذا كانت هناك مراحل تشغيلية مرتبطة بفرق مشاريع تخرج نشطة.
            </p>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
                إلغاء
              </Button>
              <Button
                variant="outline"
                onClick={handleDeleteConfirm}
                loading={deleteMutation.isPending}
                className="text-rose-600 border-rose-300 hover:bg-rose-50 font-semibold"
              >
                تأكيد الحذف
              </Button>
            </div>
          </div>
        </Modal>
      </main>
    </div>
  )
}
