import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, Mail, ArrowRight, CheckCircle2 } from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { Button } from '@/components/ui/Button'
import { InvitationsList } from '@/components/team/InvitationsList'
import { useMyInvitations, useAcceptInvitation, useRejectInvitation, useMyTeam } from '@/hooks/useTeam'

export default function InvitationsPage() {
  const { data: invitations = [], isLoading } = useMyInvitations()
  const { data: currentTeam } = useMyTeam()

  const acceptMutation = useAcceptInvitation()
  const rejectMutation = useRejectInvitation()

  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)

  const handleAccept = async (invitationId: number) => {
    setActionError(null)
    try {
      await acceptMutation.mutateAsync(invitationId)
      setActionSuccess('تم قبول الدعوة والانضمام للفريق بنجاح!')
      setTimeout(() => setActionSuccess(null), 4000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل قبول الدعوة.')
    }
  }

  const handleReject = async (invitationId: number) => {
    setActionError(null)
    try {
      await rejectMutation.mutateAsync(invitationId)
      setActionSuccess('تم رفض الدعوة.')
      setTimeout(() => setActionSuccess(null), 3000)
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'فشل رفض الدعوة.')
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-20">
      <AdminNav />

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
              <Mail className="w-6 h-6 text-blue-800" />
              دعوات الفرق الأكاديمية
            </h1>
            <p className="text-xs text-slate-500">
              الدعوات الموجهة إليك من قادة الفرق المسجلين لدى نفس المشرف الأكاديمي.
            </p>
          </div>

          {currentTeam && (
            <Link to="/team">
              <Button variant="outline" size="sm" className="text-xs font-semibold text-blue-800 border-blue-200">
                <Users className="w-4 h-4 me-1.5" />
                الانتقال لفريقي الحالي
                <ArrowRight className="w-3.5 h-3.5 ms-1.5" />
              </Button>
            </Link>
          )}
        </div>

        {/* Alerts */}
        {actionSuccess && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Invitations List */}
        {isLoading ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <div className="w-8 h-8 border-3 border-blue-800 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-slate-500 font-medium">جارٍ تحميل الدعوات...</p>
          </div>
        ) : (
          <InvitationsList
            invitations={invitations}
            onAccept={handleAccept}
            onReject={handleReject}
            isAccepting={acceptMutation.isPending}
            isRejecting={rejectMutation.isPending}
            actionError={actionError}
          />
        )}
      </main>
    </div>
  )
}
