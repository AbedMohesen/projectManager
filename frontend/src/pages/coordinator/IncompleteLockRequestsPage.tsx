import { useState } from 'react'
import { AdminNav } from '@/components/layout/AdminNav'
import {
  useIncompleteLocks,
  useApproveIncompleteLockMutation,
  useRejectIncompleteLockMutation,
} from '@/hooks/useCoordinator'
import { Badge } from '@/components/ui/Badge'
import {
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  X,
} from 'lucide-react'
import type { IncompleteLockRequest } from '@/types/coordinator'

export default function IncompleteLockRequestsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [selectedRequest, setSelectedRequest] = useState<IncompleteLockRequest | null>(null)
  const [actionType, setActionType] = useState<'approve' | 'reject' | null>(null)
  const [notes, setNotes] = useState<string>('')

  const { data: requests = [], isLoading } = useIncompleteLocks(statusFilter || undefined)
  const approveMutation = useApproveIncompleteLockMutation()
  const rejectMutation = useRejectIncompleteLockMutation()

  const pendingCount = requests.filter((r) => r.status === 'pending').length
  const approvedCount = requests.filter((r) => r.status === 'approved').length
  const rejectedCount = requests.filter((r) => r.status === 'rejected').length

  const handleActionConfirm = () => {
    if (!selectedRequest || !actionType) return

    if (actionType === 'approve') {
      approveMutation.mutate(
        { requestId: selectedRequest.id, notes: notes || undefined },
        {
          onSuccess: () => {
            setSelectedRequest(null)
            setActionType(null)
            setNotes('')
          },
        }
      )
    } else {
      rejectMutation.mutate(
        { requestId: selectedRequest.id, notes: notes || undefined },
        {
          onSuccess: () => {
            setSelectedRequest(null)
            setActionType(null)
            setNotes('')
          },
        }
      )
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
              <span>إدارة مشاريع التخرج</span>
              <span>/</span>
              <span className="text-blue-700">طلبات الفرق الناقصة</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-6 h-6 text-blue-700" />
              طلبات قفل الفرق الناقصة
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              معالجة طلبات المشرفين لقفل الفرق التي لم تكتمل نصابها قبل انتهاء المهلة (FR-16أ، BR-11)
            </p>
          </div>
        </div>

        {/* BR-11 Explanatory Alert */}
        <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-amber-900">
              قاعدة العمل الإلزامية BR-11 (حسم الفرق الناقصة):
            </h4>
            <p className="text-xs text-amber-800 leading-relaxed">
              وفق توجيهات الإصدار 1.3: إذا رفض المنسق الموافقة على قفل الفريق الناقص أو تعذر إكماله،
              <strong> لا يوجد أي توزيع آلي أو مهلة زمنية قسرية</strong>. يبقى الطلاب في حالة «معلّق — بلا
              فريق» حتى يقرر المنسق التدخل اليدوي، لضمان استقلالية القرار الأكاديمي البشري.
            </p>
          </div>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setStatusFilter('')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === ''
                ? 'bg-blue-800 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            جميع الطلبات ({requests.length})
          </button>
          <button
            onClick={() => setStatusFilter('pending')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'pending'
                ? 'bg-amber-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            طلبات قيد الانتظار ({pendingCount})
          </button>
          <button
            onClick={() => setStatusFilter('approved')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'approved'
                ? 'bg-emerald-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            الموافق عليها ({approvedCount})
          </button>
          <button
            onClick={() => setStatusFilter('rejected')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'rejected'
                ? 'bg-rose-600 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            المرفوضة ({rejectedCount})
          </button>
        </div>

        {/* Requests Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-3 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500">جارٍ تحميل طلبات القفل...</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">لا توجد طلبات قفل ناقص</h3>
              <p className="text-xs text-slate-500 mt-1">لم يتم تقديم طلبات قفل في هذه الفئة حالياً.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 text-start">الفريق</th>
                    <th className="py-3 px-4 text-start">المشرف ومقدم الطلب</th>
                    <th className="py-3 px-4 text-center">الأعضاء الحاليون</th>
                    <th className="py-3 px-4 text-start">مبرر القفل الناقص</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-end">قرار المنسق</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {requests.map((req) => {
                    const memberCount = req.team?.members?.length ?? 0
                    const limit = req.team?.team_size_limit ?? 5
                    const isPending = req.status === 'pending'

                    return (
                      <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div>
                            <span className="font-bold text-slate-900 block">{req.team?.name}</span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              مُعرّف #{req.team?.id}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="text-slate-800 font-medium block">
                            {req.supervisor?.user?.name || req.requester?.name || 'المشرف'}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(req.created_at).toLocaleDateString('ar-EG', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            {memberCount} من {limit} أعضاء
                          </span>
                        </td>

                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="text-slate-700 truncate" title={req.reason || ''}>
                            {req.reason || 'بدون مبرر مكتوب'}
                          </p>
                          {req.notes && (
                            <p className="text-[11px] text-slate-400 mt-0.5 italic">
                              ملاحظات المنسق: {req.notes}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          {req.status === 'approved' ? (
                            <Badge variant="success" className="px-2.5 py-0.5 text-[11px]">
                              <CheckCircle className="w-3 h-3 me-1 inline" />
                              تمت الموافقة وقُفل الفريق
                            </Badge>
                          ) : req.status === 'rejected' ? (
                            <Badge variant="danger" className="px-2.5 py-0.5 text-[11px]">
                              <XCircle className="w-3 h-3 me-1 inline" />
                              مرفوض (معلّق BR-11)
                            </Badge>
                          ) : (
                            <Badge variant="warning" className="px-2.5 py-0.5 text-[11px]">
                              <Clock className="w-3 h-3 me-1 inline" />
                              قيد المراجعة
                            </Badge>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-end">
                          {isPending ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedRequest(req)
                                  setActionType('approve')
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <CheckCircle className="w-3 h-3" />
                                <span>موافقة</span>
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedRequest(req)
                                  setActionType('reject')
                                }}
                                className="px-2.5 py-1.5 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>رفض</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-mono">
                              مُراجع بواسطة #{req.reviewed_by || 'المنسق'}
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Action Confirmation Modal */}
        {selectedRequest && actionType && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div
                  className={`flex items-center gap-2 font-bold text-base ${
                    actionType === 'approve' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {actionType === 'approve' ? (
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600" />
                  )}
                  <span>
                    {actionType === 'approve'
                      ? 'تأكيد الموافقة على قفل الفريق الناقص'
                      : 'تأكيد رفض طلب القفل الناقص'}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setSelectedRequest(null)
                    setActionType(null)
                  }}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="text-xs text-slate-600 space-y-2 leading-relaxed">
                {actionType === 'approve' ? (
                  <p>
                    سيتم قفل الفريق <strong>{selectedRequest.team?.name}</strong> رسمياً بالحجم الحالي (
                    {selectedRequest.team?.members?.length} أعضاء)، وإلغاء أي دعوات معلقة لهذا الفريق،
                    وتوثيق الإجراء في سجل التدقيق الأكاديمي.
                  </p>
                ) : (
                  <p>
                    سيتم رفض طلب القفل. وفق قاعدة العمل <strong>BR-11</strong>، سيبقى الفريق بحالة «قيد
                    التشكيل» ويبقى الطلاب معلقين دون أي توزيع تلقائي أو نقل قسري لحين اتخاذ قرار يدوي
                    آخر.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ملاحظات أو توجيهات المنسق:
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أدخل ملاحظات توثيق القرار..."
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => {
                    setSelectedRequest(null)
                    setActionType(null)
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleActionConfirm}
                  disabled={approveMutation.isPending || rejectMutation.isPending}
                  className={`px-4 py-2 rounded-xl text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer ${
                    actionType === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {approveMutation.isPending || rejectMutation.isPending
                    ? 'جارٍ الحفظ...'
                    : actionType === 'approve'
                    ? 'تأكيد الموافقة والقفل'
                    : 'تأكيد الرفض'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
