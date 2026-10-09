import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, CalendarDays, CheckCircle2 } from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table'
import { academicService } from '@/services/academicService'
import type { AcademicTerm, AcademicTermPayload } from '@/types/academic'

export default function AcademicTermsPage() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTerm, setEditingTerm] = useState<AcademicTerm | null>(null)
  const [formData, setFormData] = useState<AcademicTermPayload>({
    name: '',
    starts_at: '',
    ends_at: '',
    is_active: false,
    team_size: 5,
    registration_opens_at: '',
    registration_closes_at: '',
    team_formation_opens_at: '',
    team_formation_closes_at: '',
  })
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Fetch terms
  const { data: terms = [], isLoading } = useQuery({
    queryKey: ['academic-terms'],
    queryFn: () => academicService.getAcademicTerms(false),
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: academicService.createAcademicTerm,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-terms'] })
      handleCloseModal()
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'فشل إضافة الفصل الدراسي')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AcademicTermPayload }) =>
      academicService.updateAcademicTerm(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-terms'] })
      handleCloseModal()
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'فشل تحديث الفصل الدراسي')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: academicService.deleteAcademicTerm,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-terms'] })
    },
  })

  const activateMutation = useMutation({
    mutationFn: academicService.activateAcademicTerm,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['academic-terms'] })
    },
  })

  const handleOpenCreate = () => {
    setEditingTerm(null)
    setFormData({
      name: '',
      starts_at: new Date().toISOString().split('T')[0],
      ends_at: new Date(Date.now() + 150 * 86400000).toISOString().split('T')[0],
      is_active: false,
      team_size: 5,
      registration_opens_at: '',
      registration_closes_at: '',
      team_formation_opens_at: '',
      team_formation_closes_at: '',
    })
    setErrorMsg(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (term: AcademicTerm) => {
    setEditingTerm(term)
    setFormData({
      name: term.name,
      starts_at: term.starts_at ? term.starts_at.split('T')[0] : '',
      ends_at: term.ends_at ? term.ends_at.split('T')[0] : '',
      is_active: term.is_active,
      team_size: term.settings?.team_size ?? 5,
      registration_opens_at: term.settings?.registration_opens_at
        ? term.settings.registration_opens_at.split('T')[0]
        : '',
      registration_closes_at: term.settings?.registration_closes_at
        ? term.settings.registration_closes_at.split('T')[0]
        : '',
      team_formation_opens_at: term.settings?.team_formation_opens_at
        ? term.settings.team_formation_opens_at.split('T')[0]
        : '',
      team_formation_closes_at: term.settings?.team_formation_closes_at
        ? term.settings.team_formation_closes_at.split('T')[0]
        : '',
    })
    setErrorMsg(null)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingTerm(null)
    setErrorMsg(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const payload = {
      ...formData,
      registration_opens_at: formData.registration_opens_at || null,
      registration_closes_at: formData.registration_closes_at || null,
      team_formation_opens_at: formData.team_formation_opens_at || null,
      team_formation_closes_at: formData.team_formation_closes_at || null,
    }

    if (editingTerm) {
      updateMutation.mutate({ id: editingTerm.id, payload })
    } else {
      createMutation.mutate(payload)
    }
  }

  const handleDelete = (term: AcademicTerm) => {
    if (confirm(`هل أنت متأكد من حذف ${term.name}؟`)) {
      deleteMutation.mutate(term.id)
    }
  }

  const handleActivate = (term: AcademicTerm) => {
    if (confirm(`تفعيل ${term.name} كفصل رئيسي نشط؟ سيتم إلغاء تفعيل الفصول السابقة.`)) {
      activateMutation.mutate(term.id)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
              <CalendarDays className="w-7 h-7 text-blue-700" />
              إدارة الفصول الدراسية
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              إدارة مواعيد الفصول، حجم الفرق، ونوافذ التسجيل وتشكيل الفرق.
            </p>
          </div>

          <Button onClick={handleOpenCreate} variant="primary" className="gap-2 shrink-0">
            <Plus className="w-4 h-4" />
            إضافة فصل دراسي جديد
          </Button>
        </div>

        {/* Terms Table */}
        {isLoading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
            جاري تحميل الفصول الدراسية...
          </div>
        ) : terms.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
            لا توجد فصول دراسية. انقر على "إضافة فصل دراسي جديد" للبدء.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>اسم الفصل</TableHead>
                <TableHead>الفترة الزمنية</TableHead>
                <TableHead>حجم الفريق</TableHead>
                <TableHead>نافذة التسجيل</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead className="text-end">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {terms.map((term) => (
                <TableRow key={term.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {term.name}
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-slate-600 block">
                      {new Date(term.starts_at).toLocaleDateString('ar-EG')} - {new Date(term.ends_at).toLocaleDateString('ar-EG')}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-slate-700 font-medium">
                      {term.settings?.team_size ?? 5} أعضاء
                    </span>
                  </TableCell>
                  <TableCell>
                    {term.settings?.registration_opens_at && term.settings?.registration_closes_at ? (
                      <span className="text-xs text-slate-600">
                        {new Date(term.settings.registration_opens_at).toLocaleDateString('ar-EG')} إلى {new Date(term.settings.registration_closes_at).toLocaleDateString('ar-EG')}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">غير محددة</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {term.is_active ? (
                      <Badge variant="success" dot>الفصل الحالي النشط</Badge>
                    ) : (
                      <Badge variant="neutral">مؤرشف / غير نشط</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-end">
                    <div className="flex items-center justify-end gap-1">
                      {!term.is_active && (
                        <button
                          onClick={() => handleActivate(term)}
                          className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          title="تعيين كفصل نشط"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        </button>
                      )}
                      <button
                        onClick={() => handleOpenEdit(term)}
                        className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        title="تعديل الفصل وإعداداته"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(term)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="حذف الفصل الدراسي"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </main>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        maxWidth="lg"
        title={editingTerm ? 'تعديل بيانات الفصل الدراسي وإعداداته' : 'إضافة فصل دراسي جديد'}
        description="حدد مواعيد الفصل وحجم الفرق ونوافذ التسجيل وتشكيل الفرق."
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {errorMsg}
            </div>
          )}

          <Input
            id="term-name"
            label="اسم الفصل الدراسي"
            placeholder="مثال: الفصل الدراسي الأول 2026/2027"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              id="term-starts"
              type="date"
              label="تاريخ بداية الفصل"
              required
              value={formData.starts_at}
              onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })}
            />
            <Input
              id="term-ends"
              type="date"
              label="تاريخ نهاية الفصل"
              required
              value={formData.ends_at}
              onChange={(e) => setFormData({ ...formData, ends_at: e.target.value })}
            />
          </div>

          <div className="border-t border-slate-100 pt-4 mt-1">
            <h4 className="text-sm font-bold text-slate-800 mb-3">
              إعدادات مشاريع التخرج لهذا الفصل
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <Input
                id="team-size"
                type="number"
                label="حجم الفريق المعتمد"
                min={1}
                max={15}
                required
                value={formData.team_size}
                onChange={(e) => setFormData({ ...formData, team_size: Number(e.target.value) })}
                helperText="الافتراضي: 5 طلاب"
              />
              <Input
                id="reg-open"
                type="date"
                label="بداية نافذة التسجيل"
                value={formData.registration_opens_at || ''}
                onChange={(e) => setFormData({ ...formData, registration_opens_at: e.target.value })}
              />
              <Input
                id="reg-close"
                type="date"
                label="نهاية نافذة التسجيل"
                value={formData.registration_closes_at || ''}
                onChange={(e) => setFormData({ ...formData, registration_closes_at: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="team-open"
                type="date"
                label="بداية نافذة تشكيل الفرق"
                value={formData.team_formation_opens_at || ''}
                onChange={(e) => setFormData({ ...formData, team_formation_opens_at: e.target.value })}
              />
              <Input
                id="team-close"
                type="date"
                label="نهاية نافذة تشكيل الفرق"
                value={formData.team_formation_closes_at || ''}
                onChange={(e) => setFormData({ ...formData, team_formation_closes_at: e.target.value })}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="term-active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="rounded-sm border-slate-300 text-blue-700 focus:ring-blue-500 w-4 h-4"
            />
            <label htmlFor="term-active" className="text-sm font-medium text-slate-700">
              تعيين كفصل نشط حالياً (يلغي تفعيل الفصول الأخرى تلقائياً)
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-2">
            <Button type="button" variant="secondary" onClick={handleCloseModal}>
              إلغاء
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={createMutation.isPending || updateMutation.isPending}
            >
              {editingTerm ? 'حفظ التعديلات' : 'إضافة الفصل'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
