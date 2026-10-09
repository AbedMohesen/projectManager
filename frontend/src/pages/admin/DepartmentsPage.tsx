import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, FolderTree, Filter } from 'lucide-react'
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
import type { Department, DepartmentPayload } from '@/types/academic'

export default function DepartmentsPage() {
  const queryClient = useQueryClient()
  const [selectedFacultyFilter, setSelectedFacultyFilter] = useState<number | undefined>(undefined)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null)
  const [formData, setFormData] = useState<DepartmentPayload>({
    faculty_id: 1,
    name: '',
    code: '',
    is_active: true,
  })
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Fetch faculties for filter and dropdown
  const { data: faculties = [] } = useQuery({
    queryKey: ['faculties'],
    queryFn: () => academicService.getFaculties(false),
  })

  // Fetch departments
  const { data: departments = [], isLoading } = useQuery({
    queryKey: ['departments', selectedFacultyFilter],
    queryFn: () => academicService.getDepartments(selectedFacultyFilter, false),
  })

  // Mutations
  const createMutation = useMutation({
    mutationFn: academicService.createDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      queryClient.invalidateQueries({ queryKey: ['faculties'] })
      handleCloseModal()
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'فشل إضافة القسم')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: DepartmentPayload }) =>
      academicService.updateDepartment(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      handleCloseModal()
    },
    onError: (err: any) => {
      setErrorMsg(err.response?.data?.message || 'فشل تحديث القسم')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: academicService.deleteDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] })
    },
  })

  const handleOpenCreate = () => {
    setEditingDepartment(null)
    setFormData({
      faculty_id: selectedFacultyFilter || faculties[0]?.id || 1,
      name: '',
      code: '',
      is_active: true,
    })
    setErrorMsg(null)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (dept: Department) => {
    setEditingDepartment(dept)
    setFormData({
      faculty_id: dept.faculty_id,
      name: dept.name,
      code: dept.code,
      is_active: dept.is_active,
    })
    setErrorMsg(null)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingDepartment(null)
    setErrorMsg(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (editingDepartment) {
      updateMutation.mutate({ id: editingDepartment.id, payload: formData })
    } else {
      createMutation.mutate(formData)
    }
  }

  const handleDelete = (dept: Department) => {
    if (confirm(`هل أنت متأكد من حذف أو تعطيل ${dept.name}؟`)) {
      deleteMutation.mutate(dept.id)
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
              <FolderTree className="w-7 h-7 text-blue-700" />
              إدارة الأقسام الأكاديمية
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              إدارة الأقسام وتوزيعها على الكليات وتحديد رموزها وحالات نشاطها.
            </p>
          </div>

          <Button onClick={handleOpenCreate} variant="primary" className="gap-2 shrink-0">
            <Plus className="w-4 h-4" />
            إضافة قسم جديد
          </Button>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 mb-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-600 font-medium">
            <Filter className="w-4 h-4 text-slate-400" />
            <span>تصفية حسب الكلية:</span>
          </div>

          <select
            value={selectedFacultyFilter ?? ''}
            onChange={(e) =>
              setSelectedFacultyFilter(e.target.value ? Number(e.target.value) : undefined)
            }
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">جميع الكليات</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.code})
              </option>
            ))}
          </select>
        </div>

        {/* Departments Table */}
        {isLoading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
            جاري تحميل الأقسام...
          </div>
        ) : departments.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500">
            لا توجد أقسام مسجلة. انقر على "إضافة قسم جديد" للبدء.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>اسم القسم</TableHead>
                <TableHead>رمز القسم</TableHead>
                <TableHead>الكلية التابع لها</TableHead>
                <TableHead>الحالة</TableHead>
                <TableHead className="text-end">الإجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.map((dept) => (
                <TableRow key={dept.id}>
                  <TableCell className="font-semibold text-slate-900">
                    {dept.name}
                  </TableCell>
                  <TableCell>
                    <code className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-mono">
                      {dept.code}
                    </code>
                  </TableCell>
                  <TableCell>
                    <span className="text-slate-600 font-medium">
                      {dept.faculty?.name || faculties.find((f) => f.id === dept.faculty_id)?.name || `كلية #${dept.faculty_id}`}
                    </span>
                  </TableCell>
                  <TableCell>
                    {dept.is_active ? (
                      <Badge variant="success" dot>نشط</Badge>
                    ) : (
                      <Badge variant="neutral" dot>معطل</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-end">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleOpenEdit(dept)}
                        className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        title="تعديل القسم"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(dept)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="حذف أو تعطيل القسم"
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
        title={editingDepartment ? 'تعديل بيانات القسم' : 'إضافة قسم جديد'}
        description="يرجى تحديد الكلية وإدخال اسم القسم ورمزه الأكاديمي."
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-900 mb-1">
              الكلية التابع لها
              <span className="text-rose-600 ms-0.5">*</span>
            </label>
            <select
              value={formData.faculty_id}
              onChange={(e) => setFormData({ ...formData, faculty_id: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              required
            >
              {faculties.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.code})
                </option>
              ))}
            </select>
          </div>

          <Input
            id="dept-name"
            label="اسم القسم"
            placeholder="مثال: قسم علوم الحاسوب"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />

          <Input
            id="dept-code"
            label="رمز القسم (Code)"
            placeholder="مثال: CS أو CSE"
            required
            value={formData.code}
            onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
            helperText="رمز فريد داخل نفس الكلية"
          />

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="dept-active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="rounded-sm border-slate-300 text-blue-700 focus:ring-blue-500 w-4 h-4"
            />
            <label htmlFor="dept-active" className="text-sm font-medium text-slate-700">
              تفعيل القسم فوراً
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
              {editingDepartment ? 'حفظ التعديلات' : 'إضافة القسم'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
