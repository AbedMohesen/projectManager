import { useState } from 'react'
import { Search, UserPlus, Mail, BookOpen, AlertCircle, CheckCircle } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useAvailableStudents, useSendInvitation } from '@/hooks/useTeam'
import type { User } from '@/types/auth'

export interface InviteModalProps {
  isOpen: boolean
  onClose: () => void
  teamId: number
  remainingSpots: number
}

export function InviteModal({
  isOpen,
  onClose,
  teamId,
  remainingSpots,
}: InviteModalProps) {
  const [search, setSearch] = useState('')
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const { data: availableStudents = [], isLoading } = useAvailableStudents(isOpen ? teamId : undefined)
  const sendInvitationMutation = useSendInvitation()

  const filteredStudents = availableStudents.filter((student: User) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      student.name?.toLowerCase().includes(q) ||
      student.university_email?.toLowerCase().includes(q) ||
      student.university_id?.toLowerCase().includes(q)
    )
  })

  const handleInvite = async (studentId: number, studentName: string) => {
    setErrorMessage(null)
    setSuccessMessage(null)

    try {
      await sendInvitationMutation.mutateAsync({ teamId, studentId })
      setSuccessMessage(`تم إرسال الدعوة إلى الطالب ${studentName} بنجاح.`)
      setTimeout(() => setSuccessMessage(null), 3500)
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'فشل إرسال الدعوة.')
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="دعوة طالب للانضمام إلى الفريق"
      maxWidth="lg"
    >
      <div className="space-y-4">
        {/* Info Banner */}
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-800 leading-relaxed">
          وفق متطلبات النظام (BR-01 / FR-12)، تقتصر الدعوات على الطلاب المسجلين لدى نفس المشرف الأكاديمي والذين لم ينضموا بعد لأي فريق.
          المقاعد الشاغرة المتبقية في فريقك:{' '}
          <strong className="text-blue-900 font-bold font-mono">{remainingSpots} مقاعد</strong>.
        </div>

        {/* Alerts */}
        {successMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <Input
            placeholder="بحث بالاسم، البريد الجامعي، أو الرقم الأكاديمي..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-10 h-10 text-xs"
          />
        </div>

        {/* Students List */}
        <div className="max-h-72 overflow-y-auto space-y-2 pe-1">
          {isLoading ? (
            <div className="py-8 text-center">
              <div className="w-6 h-6 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-500">جارٍ جلب الطلاب المؤهلين للدعوة...</p>
            </div>
          ) : filteredStudents.length > 0 ? (
            filteredStudents.map((student: User) => {
              const displayName = student.name
                ? student.name.replace(/\s*\([^)]*\)/g, '').trim()
                : 'طالب'

              const initials = displayName
                .split(' ')
                .slice(0, 2)
                .map((n) => n[0])
                .join('') || 'ط'

              return (
                <div
                  key={student.id}
                  className="p-3 rounded-xl border border-slate-200 hover:border-blue-200 bg-white flex items-center justify-between gap-3 text-xs transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs shrink-0">
                      {initials}
                    </div>
                    <div>
                      <h5 className="font-bold text-slate-900">{displayName}</h5>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono mt-0.5">
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-slate-400" />
                          {student.university_email}
                        </span>
                        {student.department?.name && (
                          <span className="flex items-center gap-1">
                            <BookOpen className="w-3 h-3 text-slate-400" />
                            {student.department.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    loading={sendInvitationMutation.isPending}
                    onClick={() => handleInvite(student.id, displayName)}
                    className="text-blue-800 border-blue-200 hover:bg-blue-50 text-xs font-semibold shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5 me-1" />
                    إرسال دعوة
                  </Button>
                </div>
              )
            })
          ) : (
            <div className="py-8 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-xl">
              لا يوجد طلاب متاحون للدعوة حالياً لدى هذا المشرف.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <Button variant="ghost" size="sm" onClick={onClose} className="text-xs">
            إغلاق
          </Button>
        </div>
      </div>
    </Modal>
  )
}
