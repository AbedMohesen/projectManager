import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  UserPlus,
  ShieldAlert,
  LogOut,
  Clock,
  BookOpen,
  ArrowRight,
  PlusCircle,
  AlertTriangle,
  AlertCircle,
  Layers,
} from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { useAuth } from '@/hooks/useAuth'
import { useMyRegistration } from '@/hooks/useRegistration'
import {
  useMyTeam,
  useCreateTeam,
  useLeaveTeam,
  useRemoveMember,
  useCancelInvitation,
  useMyInvitations,
  useAcceptInvitation,
  useRejectInvitation,
} from '@/hooks/useTeam'
import { MemberList } from '@/components/team/MemberList'
import { InviteModal } from '@/components/team/InviteModal'
import { InvitationsList } from '@/components/team/InvitationsList'
import type { TeamInvitation } from '@/types/team'

export default function MyTeamPage() {
  const { user } = useAuth()
  const { data: myRegistration, isLoading: isLoadingReg } = useMyRegistration()
  const { data: team, isLoading: isLoadingTeam } = useMyTeam()
  const { data: invitations = [] } = useMyInvitations()

  // Mutations
  const createTeamMutation = useCreateTeam()
  const leaveTeamMutation = useLeaveTeam()
  const removeMemberMutation = useRemoveMember()
  const cancelInvitationMutation = useCancelInvitation()
  const acceptInvitationMutation = useAcceptInvitation()
  const rejectInvitationMutation = useRejectInvitation()

  // State
  const [newTeamName, setNewTeamName] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  // Modals
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false)
  const [memberToRemove, setMemberToRemove] = useState<{ id: number; name: string } | null>(null)

  const isLeader = team?.leader_id === user?.id

  // Create Team Handler
  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateError(null)

    try {
      await createTeamMutation.mutateAsync({ name: newTeamName || undefined })
      setNewTeamName('')
      setActionSuccess('تم إنشاء الفريق بنجاح وأصبحت قائداً له.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setCreateError(err.response?.data?.message || 'فشل إنشاء الفريق.')
    }
  }

  // Leave Team Handler
  const handleLeaveTeam = async () => {
    if (!team) return
    setActionError(null)
    try {
      await leaveTeamMutation.mutateAsync(team.id)
      setIsLeaveConfirmOpen(false)
      setActionSuccess('تمت مغادرة الفريق بنجاح.')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'تعذر مغادرة الفريق.')
    }
  }

  // Remove Member Handler
  const handleConfirmRemoveMember = async () => {
    if (!team || !memberToRemove) return
    setActionError(null)
    try {
      await removeMemberMutation.mutateAsync({
        teamId: team.id,
        studentId: memberToRemove.id,
      })
      setMemberToRemove(null)
      setActionSuccess(`تم استبعاد الطالب ${memberToRemove.name} من الفريق.`)
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'تعذر استبعاد العضو.')
    }
  }

  // Cancel Invitation Handler
  const handleCancelInvite = async (invitationId: number) => {
    try {
      await cancelInvitationMutation.mutateAsync(invitationId)
      setActionSuccess('تم إلغاء الدعوة بنجاح.')
      setTimeout(() => setActionSuccess(null), 3000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'تعذر إلغاء الدعوة.')
    }
  }

  // Accept Invitation Handler
  const handleAcceptInvite = async (invitationId: number) => {
    setActionError(null)
    try {
      await acceptInvitationMutation.mutateAsync(invitationId)
      setActionSuccess('تم قبول الدعوة والانضمام للفريق بنجاح!')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل قبول الدعوة.')
    }
  }

  // Reject Invitation Handler
  const handleRejectInvite = async (invitationId: number) => {
    try {
      await rejectInvitationMutation.mutateAsync(invitationId)
      setActionSuccess('تم رفض الدعوة.')
      setTimeout(() => setActionSuccess(null), 3000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل رفض الدعوة.')
    }
  }

  if (isLoadingReg || isLoadingTeam) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-blue-800 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium text-slate-600">جارٍ تحميل بيانات الفريق والتسجيل الأكاديمي...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20">
      <AdminNav />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Alerts */}
        {actionSuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
            <span>{actionSuccess}</span>
          </div>
        )}

        {actionError && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* ─── CASE 1: Student not registered with a supervisor ────────────────── */}
        {!myRegistration ? (
          <div className="bg-white rounded-2xl border border-amber-200 p-8 sm:p-10 shadow-xs text-center max-w-2xl mx-auto space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              التسجيل لدى مشرف أكاديمي مطلوب أولاً
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
              وفق اللائحة الأكاديمية (FR-11)، لا يمكن التقدم لقيادة فريق أو الانضمام لفريق قبل اعتماد تسجيلك لدى مشرف أكاديمي.
            </p>
            <div className="pt-2">
              <Link
                to="/supervisors"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-800 hover:bg-blue-900 text-white font-semibold text-sm shadow-sm transition-all"
              >
                <span>الانتقال لدليل المشرفين والتسجيل</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : !team ? (
          /* ─── CASE 2: Student has registered with supervisor, but has NO team ── */
          <div className="space-y-8">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 rounded-2xl p-6 sm:p-8 text-white shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-700/60 text-blue-100 text-xs font-semibold border border-blue-500/30">
                    <BookOpen className="w-3.5 h-3.5 text-teal-300" />
                    <span>المشرف المعتمد: {myRegistration.supervisor?.user?.name?.replace(/\s*\([^)]*\)/g, '').trim()}</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black">تشكيل فريق مشروع التخرج</h1>
                  <p className="text-sm text-blue-100/90 leading-relaxed max-w-2xl">
                    يمكنك الآن المبادرة بإنشاء فريقك الخاص لتكون قائداً له (FR-11)، أو قبول إحدى الدعوات الموجهة إليك من زملائك لدى نفس المشرف.
                  </p>
                </div>
              </div>
            </div>

            {/* BR-11 Notice for Unassigned Student */}
            <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-amber-950">الحالة الأكاديمية:</span>
                    <Badge variant="warning" className="text-[10px] font-bold bg-amber-200/80 text-amber-900 border-amber-300">
                      معلّق — بلا فريق (BR-11)
                    </Badge>
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    وفق لائحة مشاريع التخرج الأكاديمية (قاعدة <strong>BR-11</strong>): لا يتم تطبيق أي توزيع آلي للطلبة عند انتهاء مهلة التشكيل، ويبقى الطالب غير المُنضم لفريق في حالة «معلّق — بلا فريق» بانتظار التسكين اليدوي من منسق القسم.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Form to Create Team */}
              <div className="lg:col-span-6">
                <Card className="p-6 bg-white border-slate-200 shadow-sm space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <PlusCircle className="w-5 h-5 text-blue-800" />
                    <h3 className="text-base font-bold text-slate-900">إنشاء فريق جديد والتقدم للقيادة</h3>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    ستكون قائداً لهذا الفريق وستتمكن من دعوة زملائك المسجلين لدى نفس المشرف ليكتمل نصاب الفريق تلقائياً.
                  </p>

                  {createError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
                      {createError}
                    </div>
                  )}

                  <form onSubmit={handleCreateTeam} className="space-y-4 pt-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        اسم الفريق (اختياري)
                      </label>
                      <Input
                        placeholder="مثال: فريق النظم الذكية، Phoenix..."
                        value={newTeamName}
                        onChange={(e) => setNewTeamName(e.target.value)}
                        className="h-11 text-xs"
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      className="w-full bg-blue-800 hover:bg-blue-900 text-xs font-semibold py-3"
                      loading={createTeamMutation.isPending}
                    >
                      <PlusCircle className="w-4 h-4 me-1.5" />
                      تأكيد إنشاء الفريق
                    </Button>
                  </form>
                </Card>
              </div>

              {/* Received Invitations List */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-800" />
                    الدعوات الواردة إليك
                  </h3>
                  <span className="text-xs text-slate-400 font-mono">
                    {invitations.filter((i: TeamInvitation) => i.status === 'pending').length} دعوة معلقة
                  </span>
                </div>

                <InvitationsList
                  invitations={invitations}
                  onAccept={handleAcceptInvite}
                  onReject={handleRejectInvite}
                  isAccepting={acceptInvitationMutation.isPending}
                  isRejecting={rejectInvitationMutation.isPending}
                  actionError={actionError}
                />
              </div>
            </div>
          </div>
        ) : (
          /* ─── CASE 3: Student HAS an active team ───────────────────────────────── */
          <div className="space-y-8">
            {/* Team Hero Header */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={team.status === 'locked' ? 'success' : 'info'}
                      className="text-xs font-bold px-3 py-1"
                    >
                      {team.status === 'locked' ? 'مكتمل ومقفل' : 'قيد التشكيل'}
                    </Badge>

                    {isLeader ? (
                      <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                        أنت قائد الفريق
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                        عضو بالفريق
                      </span>
                    )}
                  </div>

                  <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                      {team.name || 'فريق مشروع التخرج'}
                    </h1>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                        المشرف:{' '}
                        <strong className="text-slate-800">
                          {team.supervisor?.user?.name?.replace(/\s*\([^)]*\)/g, '').trim()}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>الفصل: {team.academic_term?.name || 'الفصل الأكاديمي'}</span>
                    </div>
                  </div>
                </div>

                {/* Header Action Buttons */}
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={`/teams/${team.id}/stages`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-2xs transition-colors cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-blue-700" />
                    <span>المراحل والتسليمات (FR-18)</span>
                  </Link>

                  {isLeader && team.status === 'forming' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setIsInviteModalOpen(true)}
                      disabled={team.remaining_spots <= 0}
                      className="bg-blue-800 hover:bg-blue-900 text-xs font-semibold"
                    >
                      <UserPlus className="w-4 h-4 me-1.5" />
                      دعوة طالب جديد
                    </Button>
                  )}

                  {team.status === 'forming' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsLeaveConfirmOpen(true)}
                      className="text-rose-600 border-rose-200 hover:bg-rose-50 text-xs font-semibold"
                    >
                      <LogOut className="w-4 h-4 me-1.5" />
                      مغادرة الفريق
                    </Button>
                  )}
                </div>
              </div>

              {/* Progress & Quorum Snapshot */}
              <div className="pt-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                <div className="md:col-span-2 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>اكتمال نصاب الفريق الأكاديمي</span>
                    <span className="font-mono text-blue-800">
                      {team.active_members_count} من {team.team_size_limit} طلاب
                    </span>
                  </div>

                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        team.status === 'locked' ? 'bg-emerald-600' : 'bg-blue-800'
                      }`}
                      style={{
                        width: `${Math.min(
                          (team.active_members_count / team.team_size_limit) * 100,
                          100
                        )}%`,
                      }}
                    />
                  </div>

                  <p className="text-[11px] text-slate-400">
                    {team.status === 'locked'
                      ? 'تم قفل الفريق تلقائياً فور اكتمال النصاب المحدد (ADR-012).'
                      : `متبقي ${team.remaining_spots} مقاعد شاغرة لاكتمال النصاب وقفل الفريق تلقائياً.`}
                  </p>
                </div>

                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                  <div className="text-2xl font-black text-slate-800 font-mono">
                    {team.remaining_spots}
                  </div>
                  <div className="text-xs text-slate-500 font-medium">مقاعد شاغرة</div>
                </div>
              </div>
            </div>

            {/* Team Members List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-blue-800" />
                  أعضاء الفريق ({team.members?.length || 0})
                </h3>
              </div>

              <MemberList
                team={team}
                currentUserId={user?.id}
                isLeader={isLeader}
                onRemoveMember={(studentId, studentName) =>
                  setMemberToRemove({ id: studentId, name: studentName })
                }
                isRemoving={removeMemberMutation.isPending}
              />
            </div>

            {/* Sent Pending Invitations (for Leader) */}
            {isLeader && (team.pending_invitations?.length ?? 0) > 0 && (
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600" />
                  الدعوات المعلقة المرسلة ({team.pending_invitations?.length})
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {team.pending_invitations?.map((inv: TeamInvitation) => (
                    <div
                      key={inv.id}
                      className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/80 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-slate-900">
                          {inv.invited_student?.name?.replace(/\s*\([^)]*\)/g, '').trim() ||
                            'طالب مدعو'}
                        </div>
                        <div className="text-slate-500 font-mono text-[11px] mt-0.5">
                          {inv.invited_student?.university_email}
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCancelInvite(inv.id)}
                        loading={cancelInvitationMutation.isPending}
                        className="text-rose-600 hover:bg-rose-50 text-[11px]"
                      >
                        إلغاء الدعوة
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ─── Modal 1: Invite Peers Modal ──────────────────────────────────────── */}
      {team && (
        <InviteModal
          isOpen={isInviteModalOpen}
          onClose={() => setIsInviteModalOpen(false)}
          teamId={team.id}
          remainingSpots={team.remaining_spots}
        />
      )}

      {/* ─── Modal 2: Leave Team Confirmation ─────────────────────────────────── */}
      <Modal
        isOpen={isLeaveConfirmOpen}
        onClose={() => setIsLeaveConfirmOpen(false)}
        title="تأكيد مغادرة الفريق"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            هل أنت متأكد من رغبتك في مغادرة الفريق؟
            {isLeader && (
              <span className="block mt-2 font-semibold text-amber-800">
                ملاحظة: بصفتك قائد الفريق، ستنتقل القيادة تلقائياً لأقدم عضو بالفريق، أو يُغلق الفريق إن لم يتواجد أعضاء آخرون.
              </span>
            )}
          </p>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button variant="ghost" onClick={() => setIsLeaveConfirmOpen(false)}>
              تراجع
            </Button>
            <Button
              variant="outline"
              onClick={handleLeaveTeam}
              loading={leaveTeamMutation.isPending}
              className="text-rose-600 border-rose-300 hover:bg-rose-50 font-semibold"
            >
              تأكيد المغادرة
            </Button>
          </div>
        </div>
      </Modal>

      {/* ─── Modal 3: Remove Member Confirmation ──────────────────────────────── */}
      <Modal
        isOpen={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        title="تأكيد استبعاد العضو"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 leading-relaxed">
            هل أنت متأكد من استبعاد الطالب <strong>{memberToRemove?.name}</strong> من الفريق؟
            سيصبح المقعد شاغراً لدعوة طالب آخر.
          </p>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button variant="ghost" onClick={() => setMemberToRemove(null)}>
              إلغاء
            </Button>
            <Button
              variant="outline"
              onClick={handleConfirmRemoveMember}
              loading={removeMemberMutation.isPending}
              className="text-rose-600 border-rose-300 hover:bg-rose-50 font-semibold"
            >
              تأكيد الاستبعاد
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
