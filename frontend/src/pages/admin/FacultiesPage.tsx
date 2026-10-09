import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, Building2 } from 'lucide-react'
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
import type { Faculty, FacultyPayload } from '@/types/academic'

export default function FacultiesPage() {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingFaculty, setEditingFaculty] = useState<Faculty | null>(null)
  const [formData, setFormData] = useState<FacultyPayload>({
    name: '',
    code: '',
    is_active: true,
  })
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Fetch faculties
  const { data: faculties = [], isLoading } = useQuery({
    queryKey: ['faculties'],
    queryFn: () => academicService.getFaculties(false),
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: academicService.createFaculty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faculties'] })
      handleCloseModal()
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'فشل إضافة الكلية')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: FacultyPayload }) =>
      academicService.updateFaculty(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faculties'] })
      handleCloseModal()
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'فشل تحديث الكلية')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: academicService.deleteFaculty,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faculties'] })
    },
  })

  const handleOpenCreate = () => {
    setEditingFaculty(null)
    setFormData({ name: '', code: '', is_active: true })
    setErrorMsg(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (faculty: Faculty) => {
    setEditingFaculty(faculty)
    setFormData({
      name: faculty.name,
      code: faculty.code,
      is_active: faculty.is_active,
    })
    setErrorMsg(null)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingFaculty(null)
    setErrorMsg(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (editingFaculty) {
      updateMutation.mutate({ id: editingFaculty.id, payload: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const handleDelete = (faculty: Faculty) => {
    if (confirm(`هل أنت متأكد من حذف أو تعطيل ${faculty.name}؟`)) {
      deleteMutation.mutate(faculty.id)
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
              <Building2 className="w-7 h-7 text-blue-700" />
              إدارة الكليات
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              إدارة الهيكل الأكاديمي للكليات، رموزها الرسمية، وحالات تفعيلها.
            </p>
          </div>

          <Button onClick={handleOpenCreate} variant="primary" className="gap-2 shrink-0">
            <Plus className="w-4 h-4" />
            إضافة كلية جديدة
          </Button>
        </div>

        {/* Faculties Table */}
        {isLoading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
            جاري تحميل الكليات...
          </div>
        ) : faculties.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
            لا توجد كليات مسجلة حالياً. انقر على "إضافة كلية جديدة" للبدء.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>اسم الكلية</TableHead>
                <TableHead>الرمز</TableHead>
                <TableHead>عدد الأقسام</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead className="text-end">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {faculties.map((faculty) => (
                <TableRow key={faculty.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {faculty.name}
                  </TableCell>
                  <TableCell>
                    <code className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-mono">
                      {faculty.code}
                    </code>
                  </TableCell>
                  <TableCell>
                    <span className="text-slate-600">
                      {faculty.departments_count ?? 0} قسم
                    </span>
                  </TableCell>
                  <TableCell>
                    {faculty.is_active ? (
                      <Badge variant="success" dot>نشطة</Badge>
                    ) : (
                      <Badge variant="neutral" dot>معطلة</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-end">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOpenEdit(faculty)}
                        className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        title="تعديل الكلية"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(faculty)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="حذف أو تعطيل الكلية"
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
        title={editingFaculty ? 'تعديل بيانات الكلية' : 'إضافة كلية جديدة'}
        description="يرجى إدخال اسم الكلية ورمزها الرسمي المعتمد."
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {errorMsg}
            </div>
          )}

          <Input
            id="faculty-name"
            label="اسم الكلية"
            placeholder="مثال: كلية الهندسة"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <Input
            id="faculty-code"
            label="رمز الكلية (Code)"
            placeholder="مثال: ENG أو IT"
            required
            value={formData.code}
            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
            helperText="رمز فريد يُستخدم في التقارير والربط الأكاديمي"
          />

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="faculty-active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="rounded-sm border-slate-300 text-blue-700 focus:ring-blue-500 w-4 h-4"
            />
            <label htmlFor="faculty-active" className="text-sm font-medium text-slate-700">
              تفعيل الكلية فوراً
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
              {editingFaculty ? 'حفظ التعديلات' : 'إضافة الكلية'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
