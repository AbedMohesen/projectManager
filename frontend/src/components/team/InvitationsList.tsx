import { Check, X, Users, BookOpen, Calendar, Clock, AlertCircle } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import type { TeamInvitation } from '@/types/team'

export interface InvitationsListProps {
  invitations: TeamInvitation[]
  onAccept: (invitationId: number) => void
  onReject: (invitationId: number) => void
  isAccepting?: boolean
  isRejecting?: boolean
  actionError?: string | null
}

export function InvitationsList({
  invitations,
  onAccept,
  onReject,
  isAccepting,
  isRejecting,
  actionError,
}: InvitationsListProps) {
  if (invitations.length === 0) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
        <h4 className="text-sm font-bold text-slate-700">لا توجد دعوات واردة حالياً</h4>
        <p className="text-xs text-slate-400 mt-1">
          ستظهر هنا الدعوات التي يرسلها إليك قادة الفرق الأكاديمية للانضمام لمشاريعهم.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {actionError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {invitations.map((inv: TeamInvitation) => {
        const team = inv.team
        const leader = inv.invited_by_user || team?.leader
        const isPending = inv.status === 'pending'

        return (
          <Card
            key={inv.id}
            className={`p-5 bg-white border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
              isPending ? 'border-blue-200 shadow-xs' : 'border-slate-200 opacity-80'
            }`}
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <h4 className="text-base font-bold text-slate-900">
                  {team?.name || 'فريق مشروع تخرج'}
                </h4>
                <Badge
                  variant={
                    inv.status === 'pending'
                      ? 'warning'
                      : inv.status === 'accepted'
                      ? 'success'
                      : 'neutral'
                  }
                  className="text-xs font-semibold"
                >
                  {inv.status_label || inv.status}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1 font-medium text-slate-700">
                  <Users className="w-3.5 h-3.5 text-blue-700" />
                  القائد: {leader?.name ? leader.name.replace(/\s*\([^)]*\)/g, '').trim() : 'قائد الفريق'}
                </span>

                {team?.supervisor?.user && (
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                    المشرف: {team.supervisor.user.name.replace(/\s*\([^)]*\)/g, '').trim()}
                  </span>
                )}

                <span className="flex items-center gap-1 font-mono text-slate-400">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(inv.created_at).toLocaleDateString('ar-EG', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
              </div>
            </div>

            {/* Actions for pending invitations */}
            {isPending ? (
              <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
                <Button
                  variant="primary"
                  size="sm"
                  loading={isAccepting}
                  onClick={() => onAccept(inv.id)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold"
                >
                  <Check className="w-3.5 h-3.5 me-1" />
                  قبول والانضمام
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  loading={isRejecting}
                  onClick={() => onReject(inv.id)}
                  className="text-rose-600 border-rose-200 hover:bg-rose-50 text-xs font-semibold"
                >
                  <X className="w-3.5 h-3.5 me-1" />
                  رفض
                </Button>
              </div>
            ) : (
              <div className="text-xs text-slate-400 font-mono flex items-center gap-1">
                <Clock className="w-3 h-3" />
                تم الرد: {inv.responded_at ? new Date(inv.responded_at).toLocaleDateString('ar-EG') : '—'}
              </div>
            )}
          </Card>
        )
      })}
    </div>
  )
}
