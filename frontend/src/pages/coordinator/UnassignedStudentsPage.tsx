import { useState } from 'react'
import { AdminNav } from '@/components/layout/AdminNav'
import {
  useUnassignedStudents,
  useCoordinatorTeams,
  useAssignStudentMutation,
} from '@/hooks/useCoordinator'
import { Badge } from '@/components/ui/Badge'
import {
  UserX,
  AlertOctagon,
  UserCheck,
  CheckCircle2,
  Building2,
  Mail,
  GraduationCap,
  X,
  PlusCircle,
} from 'lucide-react'
import type { UnassignedStudent } from '@/types/coordinator'

export default function UnassignedStudentsPage() {
  const [selectedStudent, setSelectedStudent] = useState<{
    student: UnassignedStudent
    supervisorId: number
    supervisorName: string
  } | null>(null)
  const [selectedTeamId, setSelectedTeamId] = useState<number | ''>('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const { data: groups = [], isLoading } = useUnassignedStudents()
  const { data: allTeams = [] } = useCoordinatorTeams()
  const assignMutation = useAssignStudentMutation()

  const totalUnassigned = groups.reduce((acc, g) => acc + g.count, 0)

  // Forming teams under the selected supervisor with available space
  const availableTeamsForStudent = selectedStudent
    ? allTeams.filter((t) => {
        const activeCount = t.active_members_count ?? t.members?.length ?? 0
        const limit = t.team_size_limit || 5
        return (
          t.supervisor_id === selectedStudent.supervisorId &&
          t.status === 'forming' &&
          activeCount < limit
        )
      })
    : []

  const handleAssignConfirm = () => {
    if (!selectedStudent || !selectedTeamId) return
    setErrorMessage(null)

    assignMutation.mutate(
      {
        teamId: Number(selectedTeamId),
        studentId: selectedStudent.student.id,
      },
      {
        onSuccess: () => {
          setSelectedStudent(null)
          setSelectedTeamId('')
        },
        onError: (err: any) => {
          setErrorMessage(err.response?.data?.message || 'حدث خطأ أثناء التعيين اليدوي.')
        },
      }
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold mb-1">
              <span>إدارة مشاريع التخرج</span>
              <span>/</span>
              <span className="text-rose-700">حالات حرجة</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <UserX className="w-6 h-6 text-rose-600" />
              الطلاب المعلقون بلا فريق (حالة حرجة — BR-11)
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              متابعة الطلاب المسجلين لدى المشرفين والذين لم ينضموا لأي فريق وتوزيعهم يدوياً (FR-15)
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1.5 rounded-xl bg-rose-100 text-rose-800 text-xs font-bold border border-rose-200">
              إجمالي الطلاب المعلقين: {totalUnassigned} طالب
            </span>
          </div>
        </div>

        {/* BR-11 Critical Banner */}
        <div className="bg-rose-50 border-2 border-rose-300/80 rounded-2xl p-5 shadow-xs flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
            <AlertOctagon className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-rose-950">
              تنبيه حرج وإلزامي وفق ميثاق الإصدار 1.3 (قاعدة BR-11 & FR-15):
            </h3>
            <p className="text-xs text-rose-800 leading-relaxed">
              وفق بنود المنصة الصارمة: <strong>يُمنع منعاً باتاً أي توزيع آلي للطلاب</strong>. الطالب المعلق لا
              يستطيع رفع أي تسليم دراسي حتى يتم ضمه لفريق عمل. المسؤولية تقع حصراً على المنسق الأكاديمي
              لإجراء التوزيع اليدوي إلى الفرق قيد التشكيل المتاحة لدى نفس المشرف، دون تجاوز الحد الأقصى
              لحجم الفريق (FR-15أ).
            </p>
          </div>
        </div>

        {/* Unassigned Students Grouped by Supervisor */}
        {isLoading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
            <div className="w-8 h-8 border-3 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-500">جارٍ فحص سجلات التسجيل الأكاديمي...</p>
          </div>
        ) : groups.length === 0 ? (
          <div className="bg-white rounded-2xl border border-emerald-200 p-12 text-center shadow-xs space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-emerald-900">
              رائع! لا يوجد أي طالب معلّق بلا فريق
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              جميع الطلاب المسجلين لدى المشرفين الأكاديميين منضمون حالياً إلى فرق عمل نشطة.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {groups.map((group) => (
              <div
                key={group.supervisor.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
              >
                {/* Supervisor Group Header */}
                <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        المشرف: {group.supervisor.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {group.supervisor.department || 'القسم الأكاديمي'}
                      </p>
                    </div>
                  </div>

                  <Badge variant="danger" className="px-3 py-1 text-xs self-start sm:self-auto font-bold">
                    <UserX className="w-3.5 h-3.5 me-1 inline" />
                    {group.count} طلاب معلّقين لدى هذا المشرف
                  </Badge>
                </div>

                {/* Students Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs">
                    <thead className="bg-white text-slate-500 font-semibold border-b border-slate-100">
                      <tr>
                        <th className="py-3 px-6 text-start">اسم الطالب</th>
                        <th className="py-3 px-6 text-start">الرقم الجامعي والبريد</th>
                        <th className="py-3 px-6 text-start">القسم الأكاديمي</th>
                        <th className="py-3 px-6 text-center">تاريخ اعتماد التسجيل</th>
                        <th className="py-3 px-6 text-center">الحالة الأكاديمية</th>
                        <th className="py-3 px-6 text-end">التوزيع اليدوي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {group.students.map((student) => (
                        <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3.5 px-6 font-bold text-slate-900">{student.name}</td>

                          <td className="py-3.5 px-6">
                            <span className="font-mono text-slate-800 block">
                              {student.university_id}
                            </span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Mail className="w-3 h-3" />
                              {student.email}
                            </span>
                          </td>

                          <td className="py-3.5 px-6 text-slate-700">
                            {student.department || 'غير محدد'}
                          </td>

                          <td className="py-3.5 px-6 text-center text-slate-500">
                            {new Date(student.registered_at).toLocaleDateString('ar-EG', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </td>

                          <td className="py-3.5 px-6 text-center">
                            <Badge variant="danger" className="px-2.5 py-0.5 text-[11px]">
                              {student.status_label || 'معلّق — بلا فريق'}
                            </Badge>
                          </td>

                          <td className="py-3.5 px-6 text-end">
                            <button
                              onClick={() => {
                                setSelectedStudent({
                                  student,
                                  supervisorId: group.supervisor.id,
                                  supervisorName: group.supervisor.name,
                                })
                                setSelectedTeamId('')
                                setErrorMessage(null)
                              }}
                              className="px-3 py-1.5 rounded-lg bg-blue-800 hover:bg-blue-900 text-white font-semibold text-[11px] inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                              <span>تعيين لفريق</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Manual Assign Modal */}
        {selectedStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-blue-900 font-bold text-base">
                  <UserCheck className="w-5 h-5 text-blue-700" />
                  <span>توزيع الطالب يدوياً لفريق عمل</span>
                </div>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <p>
                  <strong>الطالب:</strong> {selectedStudent.student.name} (
                  {selectedStudent.student.university_id})
                </p>
                <p>
                  <strong>المشرف:</strong> {selectedStudent.supervisorName}
                </p>
                <p className="text-slate-500 text-[11px]">
                  وفق قاعدة BR-01: يُسمح حصراً بتعيين الطالب لفرق مسجلة لدى نفس المشرف.
                </p>
              </div>

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
                  {errorMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  اختر الفريق قيد التشكيل المستهدف:
                </label>
                {availableTeamsForStudent.length === 0 ? (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                    لا توجد فرق قيد التشكيل تملك شواغر لدى هذا المشرف حالياً.
                  </div>
                ) : (
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value ? Number(e.target.value) : '')}
                    className="w-full p-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 bg-white focus:outline-none focus:border-blue-700"
                  >
                    <option value="">-- اختر الفريق لإضافة الطالب --</option>
                    {availableTeamsForStudent.map((t) => {
                      const count = t.active_members_count ?? t.members?.length ?? 0
                      const limit = t.team_size_limit || 5
                      return (
                        <option key={t.id} value={t.id}>
                          {t.name} (القائد: {t.leader?.name || 'بدون قائد'}) — {count} / {limit} أعضاء
                        </option>
                      )
                    })}
                  </select>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleAssignConfirm}
                  disabled={!selectedTeamId || assignMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {assignMutation.isPending ? 'جارٍ التعيين...' : 'تأكيد التعيين اليدوي'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
