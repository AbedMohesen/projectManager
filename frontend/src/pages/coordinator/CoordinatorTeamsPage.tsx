import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AdminNav } from '@/components/layout/AdminNav'
import {
  useCoordinatorTeams,
  useUnlockTeamMutation,
  useTransferTeamMutation,
  useBulkLockMutation,
  useRequestIncompleteLockMutation,
} from '@/hooks/useCoordinator'
import { useSupervisors } from '@/hooks/useSupervisors'
import { useAuth } from '@/hooks/useAuth'
import { Badge } from '@/components/ui/Badge'
import {
  Lock,
  Unlock,
  Users,
  Search,
  ArrowRightLeft,
  ShieldAlert,
  GraduationCap,
  X,
  FileText,
  CheckCircle2,
  Layers,
} from 'lucide-react'
import type { Team } from '@/types/team'
import type { SupervisorProfile } from '@/types/supervisor'

export default function CoordinatorTeamsPage() {
  const { user } = useAuth()
  const roleName = user?.role?.name
  const isAdmin = roleName === 'admin'
  const isCoordinator = roleName === 'coordinator'
  const isSupervisor = roleName === 'supervisor'

  const [statusFilter, setStatusFilter] = useState<string>('')
  const [searchTerm, setSearchTerm] = useState<string>('')

  // Modals state
  const [unlockTarget, setUnlockTarget] = useState<Team | null>(null)
  const [unlockReason, setUnlockReason] = useState<string>('')
  const [transferTarget, setTransferTarget] = useState<Team | null>(null)
  const [newSupervisorId, setNewSupervisorId] = useState<number | ''>('')
  const [transferReason, setTransferReason] = useState<string>('')
  const [bulkLockSupervisorId, setBulkLockSupervisorId] = useState<number | ''>('')
  const [isBulkLockModalOpen, setIsBulkLockModalOpen] = useState(false)

  // Incomplete lock request state
  const [incompleteLockTarget, setIncompleteLockTarget] = useState<Team | null>(null)
  const [incompleteLockReason, setIncompleteLockReason] = useState<string>('')
  const [incompleteLockSuccess, setIncompleteLockSuccess] = useState<string | null>(null)
  const [incompleteLockError, setIncompleteLockError] = useState<string | null>(null)

  const { data: teams = [], isLoading } = useCoordinatorTeams({
    status: statusFilter || undefined,
    search: searchTerm || undefined,
  })

  const { data: supervisorsData } = useSupervisors()
  const supervisors: SupervisorProfile[] = supervisorsData?.data ?? []

  const unlockMutation = useUnlockTeamMutation()
  const transferMutation = useTransferTeamMutation()
  const bulkLockMutation = useBulkLockMutation()
  const requestIncompleteLockMutation = useRequestIncompleteLockMutation()

  // Stats calculation
  const totalTeams = teams.length
  const formingCount = teams.filter((t) => t.status === 'forming').length
  const lockedCount = teams.filter((t) => t.status === 'locked').length

  const handleUnlockConfirm = () => {
    if (!unlockTarget) return
    unlockMutation.mutate(
      { teamId: unlockTarget.id, reason: unlockReason || undefined },
      {
        onSuccess: () => {
          setUnlockTarget(null)
          setUnlockReason('')
        },
      }
    )
  }

  const handleTransferConfirm = () => {
    if (!transferTarget || !newSupervisorId) return
    transferMutation.mutate(
      {
        teamId: transferTarget.id,
        payload: {
          new_supervisor_id: Number(newSupervisorId),
          reason: transferReason || undefined,
        },
      },
      {
        onSuccess: () => {
          setTransferTarget(null)
          setNewSupervisorId('')
          setTransferReason('')
        },
      }
    )
  }

  const handleBulkLockConfirm = () => {
    if (!bulkLockSupervisorId) return
    bulkLockMutation.mutate(Number(bulkLockSupervisorId), {
      onSuccess: () => {
        setIsBulkLockModalOpen(false)
        setBulkLockSupervisorId('')
      },
    })
  }

  const handleRequestIncompleteLockConfirm = () => {
    if (!incompleteLockTarget) return
    setIncompleteLockError(null)
    requestIncompleteLockMutation.mutate(
      { teamId: incompleteLockTarget.id, reason: incompleteLockReason || undefined },
      {
        onSuccess: () => {
          setIncompleteLockTarget(null)
          setIncompleteLockReason('')
          setIncompleteLockSuccess('تم إرسال طلب قفل الفريق الناقص بنجاح إلى المنسق للمراجعة.')
          setTimeout(() => setIncompleteLockSuccess(null), 4000)
        },
        onError: (err: any) => {
          setIncompleteLockError(err.response?.data?.message || 'فشل إرسال طلب القفل الناقص.')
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
              <span className="text-blue-700">شؤون الفرق والقفل</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-blue-700" />
              {isSupervisor ? 'فرق مشاريع التخرج المشرف عليها' : 'إدارة فرق مشاريع التخرج'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isSupervisor
                ? 'متابعة نصاب الفرق التابعة لك وتقديم طلبات القفل للفرق غير المكتملة (FR-16أ)'
                : 'متابعة نصاب الفرق، القفل التلقائي والاستثنائي، والنقل بين المشرفين (المرحلة 1.0.7)'}
            </p>
          </div>

          {(isCoordinator || isAdmin) && (
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsBulkLockModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4 text-amber-400" />
                <span>قفل جماعي لفرق مشرف</span>
              </button>
            </div>
          )}
        </div>

        {/* Success Alert */}
        {incompleteLockSuccess && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{incompleteLockSuccess}</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-500">إجمالي الفرق النشطة</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{totalTeams}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-amber-600">فرق قيد التشكيل</p>
              <p className="text-2xl font-bold text-amber-900 mt-1">{formingCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Unlock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-600">فرق مكتملة ومقفلة</p>
              <p className="text-2xl font-bold text-emerald-900 mt-1">{lockedCount}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto">
            <button
              onClick={() => setStatusFilter('')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === ''
                  ? 'bg-blue-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              جميع الحالات ({totalTeams})
            </button>
            <button
              onClick={() => setStatusFilter('forming')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === 'forming'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              قيد التشكيل ({formingCount})
            </button>
            <button
              onClick={() => setStatusFilter('locked')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === 'locked'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              مكتمل ومقفل ({lockedCount})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute start-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="بحث باسم الفريق أو القائد..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full ps-9 pe-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700 focus:bg-white"
            />
          </div>
        </div>

        {/* Teams Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-3 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500">جارٍ تحميل قائمة الفرق...</p>
            </div>
          ) : teams.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">لا توجد فرق مطابقة</h3>
              <p className="text-xs text-slate-500 mt-1">لم يتم العثور على أي فريق بالمعايير المختارة.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 text-start">الفريق</th>
                    <th className="py-3 px-4 text-start">المشرف الأكاديمي</th>
                    <th className="py-3 px-4 text-start">قائد الفريق</th>
                    <th className="py-3 px-4 text-center">نصاب الأعضاء</th>
                    <th className="py-3 px-4 text-center">حالة القفل</th>
                    <th className="py-3 px-4 text-end">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teams.map((team) => {
                    const activeCount = team.active_members_count ?? team.members?.length ?? 0
                    const limit = team.team_size_limit || 5
                    const isLocked = team.status === 'locked'

                    return (
                      <tr key={team.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div>
                            <span className="font-bold text-slate-900 block">{team.name}</span>
                            <span className="text-[11px] text-slate-400 font-mono">#{team.id}</span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="text-slate-800 font-medium block">
                            {team.supervisor?.user?.name || 'غير محدد'}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {team.supervisor?.user?.department?.name || ''}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          {team.leader ? (
                            <div>
                              <span className="text-slate-800 font-medium block">{team.leader.name}</span>
                              <span className="text-[11px] text-slate-400 font-mono">
                                {team.leader.university_id || team.leader.university_email}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">بدون قائد</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span className="font-bold text-slate-800">
                              {activeCount} / {limit}
                            </span>
                            <div className="w-20 bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                              <div
                                className={`h-full ${
                                  activeCount >= limit ? 'bg-emerald-500' : 'bg-blue-600'
                                }`}
                                style={{ width: `${Math.min(100, (activeCount / limit) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          {isLocked ? (
                            <Badge variant="success" className="px-2.5 py-0.5 text-[11px]">
                              <Lock className="w-3 h-3 me-1 inline" />
                              مكتمل ومقفل
                            </Badge>
                          ) : team.latest_incomplete_lock_request?.status === 'pending' ||
                            team.latestIncompleteLockRequest?.status === 'pending' ? (
                            <div className="flex flex-col items-center gap-1">
                              <Badge variant="warning" className="px-2.5 py-0.5 text-[11px]">
                                <Unlock className="w-3 h-3 me-1 inline" />
                                قيد التشكيل
                              </Badge>
                              <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                طلب قفل ناقص معلّق
                              </span>
                            </div>
                          ) : (
                            <Badge variant="warning" className="px-2.5 py-0.5 text-[11px]">
                              <Unlock className="w-3 h-3 me-1 inline" />
                              قيد التشكيل
                            </Badge>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-end">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              to={`/teams/${team.id}/stages`}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                              title="استعراض وتعديل مراحل الفريق والمهل (FR-18)"
                            >
                              <Layers className="w-3 h-3 text-blue-600" />
                              <span>المراحل</span>
                            </Link>
                            {isLocked ? (
                              (isCoordinator || isAdmin) && (
                                <button
                                  onClick={() => setUnlockTarget(team)}
                                  className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                                  title="فك القفل استثنائياً"
                                >
                                  <Unlock className="w-3 h-3" />
                                  <span>فك القفل</span>
                                </button>
                              )
                            ) : (
                              <>
                                {team.latest_incomplete_lock_request?.status === 'pending' ||
                                team.latestIncompleteLockRequest?.status === 'pending' ? (
                                  <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                                    قيد المراجعة
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => setIncompleteLockTarget(team)}
                                    className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                                    title="طلب قفل الفريق كناقص (FR-16أ)"
                                  >
                                    <FileText className="w-3 h-3" />
                                    <span>طلب قفل ناقص</span>
                                  </button>
                                )}
                              </>
                            )}

                            {(isCoordinator || isAdmin) && (
                              <button
                                onClick={() => setTransferTarget(team)}
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                                title="نقل الفريق لمشرف آخر"
                              >
                                <ArrowRightLeft className="w-3 h-3" />
                                <span>نقل</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Modal: Unlock Team */}
        {unlockTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-700 font-bold text-base">
                  <ShieldAlert className="w-5 h-5 text-amber-600" />
                  <span>فك قفل الفريق استثنائياً</span>
                </div>
                <button
                  onClick={() => setUnlockTarget(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                سيتم فك قفل الفريق <strong>{unlockTarget.name}</strong> وإعادته لحالة{' '}
                <span className="text-amber-700 font-semibold">«قيد التشكيل»</span>. وفق المتطلب FR-17أ،
                تعتبر هذه عملية استثنائية وتُوثق في سجل التدقيق (Audit Log).
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  سبب فك القفل (إلزامي للتوثيق):
                </label>
                <textarea
                  rows={3}
                  value={unlockReason}
                  onChange={(e) => setUnlockReason(e.target.value)}
                  placeholder="اكتب مبرر فك القفل الاستثنائي..."
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setUnlockTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleUnlockConfirm}
                  disabled={unlockMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {unlockMutation.isPending ? 'جارٍ الفك...' : 'تأكيد فك القفل'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Transfer Team */}
        {transferTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                  <ArrowRightLeft className="w-5 h-5 text-blue-700" />
                  <span>نقل الفريق لمشرف بديل</span>
                </div>
                <button
                  onClick={() => setTransferTarget(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                نقل الفريق <strong>{transferTarget.name}</strong> إلى مشرف آخر وفق المتطلب FR-17.
                سيتم تحديث ارتباط الفريق وسجلات تسجيل الطلاب لضمان مطابقة المشرف مع الحفاظ على التاريخ.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  المشرف الجديد المستهدف:
                </label>
                <select
                  value={newSupervisorId}
                  onChange={(e) => setNewSupervisorId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 bg-white focus:outline-none focus:border-blue-700"
                >
                  <option value="">-- اختر المشرف البديل --</option>
                  {supervisors
                    .filter((s: SupervisorProfile) => s.id !== transferTarget.supervisor_id)
                    .map((s: SupervisorProfile) => (
                      <option key={s.id} value={s.id}>
                        {s.user?.name} ({s.user?.department?.name || 'القسم'}) — السعة المتاحة: {s.capacity}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  مبرر النقل:
                </label>
                <textarea
                  rows={2}
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder="سبب النقل..."
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setTransferTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleTransferConfirm}
                  disabled={!newSupervisorId || transferMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-blue-800 hover:bg-blue-900 text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {transferMutation.isPending ? 'جارٍ النقل...' : 'تأكيد النقل'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Bulk Lock */}
        {isBulkLockModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900 font-bold text-base">
                  <Lock className="w-5 h-5 text-amber-600" />
                  <span>قفل جماعي لفرق المشرف</span>
                </div>
                <button
                  onClick={() => setIsBulkLockModalOpen(false)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                وفق المتطلب FR-17ج، يستطيع المنسق إغلاق دورة التشكيل وقفل كل فرق مشرف معين دفعة واحدة.
                سيتم قفل جميع الفرق المؤهلة (التي تضم عضواً واحداً على الأقل) وإلغاء الدعوات المعلقة.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  اختر المشرف:
                </label>
                <select
                  value={bulkLockSupervisorId}
                  onChange={(e) => setBulkLockSupervisorId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full p-2.5 border border-slate-200 rounded-xl text-xs text-slate-800 bg-white focus:outline-none focus:border-blue-700"
                >
                  <option value="">-- اختر المشرف لقفل فرقه --</option>
                  {supervisors.map((s: SupervisorProfile) => (
                    <option key={s.id} value={s.id}>
                      {s.user?.name} ({s.user?.department?.name || 'القسم'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setIsBulkLockModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleBulkLockConfirm}
                  disabled={!bulkLockSupervisorId || bulkLockMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  {bulkLockMutation.isPending ? 'جارٍ القفل الجماعي...' : 'تأكيد القفل الجماعي'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Request Incomplete Lock Modal (FR-16أ, US-012) */}
        {incompleteLockTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">طلب قفل الفريق كناقص (FR-16أ)</h3>
                    <p className="text-[11px] text-slate-500">فريق: {incompleteLockTarget.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIncompleteLockTarget(null)
                    setIncompleteLockReason('')
                    setIncompleteLockError(null)
                  }}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                وفق اللائحة (FR-16أ، US-012): يقدم المشرف طلباً لقفل الفريق الحالي ذي النصاب غير المكتمل قبل انتهاء المهلة، مشفوعاً بالمبرر الأكاديمي، ليقوم المنسق بمراجعته والبت فيه (BR-11).
              </p>

              {incompleteLockError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {incompleteLockError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  المبرر الأكاديمي لطلب القفل (اختياري)
                </label>
                <textarea
                  value={incompleteLockReason}
                  onChange={(e) => setIncompleteLockReason(e.target.value)}
                  placeholder="اذكر أسباب طلب قفل الفريق رغم عدم اكتمال نصابه (مثل: طبيعة المشروع، كفاية عدد الطلبة الحاليين...)"
                  rows={3}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-700 focus:bg-white resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => {
                    setIncompleteLockTarget(null)
                    setIncompleteLockReason('')
                    setIncompleteLockError(null)
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleRequestIncompleteLockConfirm}
                  disabled={requestIncompleteLockMutation.isPending}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {requestIncompleteLockMutation.isPending ? 'جارٍ الإرسال...' : 'تأكيد إرسال الطلب للمنسق'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
