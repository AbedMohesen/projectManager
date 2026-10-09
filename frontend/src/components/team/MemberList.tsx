import { Crown, Mail, Trash2, UserCheck, Calendar } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import type { Team, TeamMember } from '@/types/team'

export interface MemberListProps {
  team: Team
  currentUserId?: number
  isLeader: boolean
  onRemoveMember: (studentId: number, studentName: string) => void
  isRemoving?: boolean
}

export function MemberList({
  team,
  currentUserId,
  isLeader,
  onRemoveMember,
  isRemoving,
}: MemberListProps) {
  const members = team.members || []

  return (
    <div className="space-y-3">
      {members.map((member: TeamMember) => {
        const student = member.student
        const isThisLeader = team.leader_id === member.student_id
        const isMe = currentUserId === member.student_id

        const displayName = student?.name
          ? student.name.replace(/\s*\([^)]*\)/g, '').trim()
          : `طالب #${member.student_id}`

        const initials = displayName
          .split(' ')
          .slice(0, 2)
          .map((n) => n[0])
          .join('') || 'ط'

        return (
          <div
            key={member.id}
            className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              isMe
                ? 'bg-blue-50/40 border-blue-200'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            {/* Student info */}
            <div className="flex items-center gap-3.5">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-xs ${
                  isThisLeader
                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {isThisLeader ? <Crown className="w-5 h-5 text-amber-600" /> : initials}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-slate-900 text-sm">{displayName}</h4>
                  {isMe && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                      أنت
                    </span>
                  )}
                  {isThisLeader ? (
                    <Badge variant="warning" className="text-[10px] font-bold bg-amber-50 text-amber-800 border-amber-300">
                      قائد الفريق
                    </Badge>
                  ) : (
                    <Badge variant="neutral" className="text-[10px] font-semibold text-slate-600 bg-slate-100">
                      عضو
                    </Badge>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500 font-mono">
                  {student?.university_email && (
                    <span className="flex items-center gap-1 text-[11px]">
                      <Mail className="w-3 h-3 text-slate-400" />
                      {student.university_email}
                    </span>
                  )}
                  {student?.university_id && (
                    <span className="flex items-center gap-1 text-[11px]">
                      <UserCheck className="w-3 h-3 text-slate-400" />
                      {student.university_id}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Calendar className="w-3 h-3" />
                    انضم: {new Date(member.joined_at).toLocaleDateString('ar-EG')}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions: Leader can remove other members while forming */}
            {isLeader && !isThisLeader && team.status === 'forming' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRemoveMember(member.student_id, displayName)}
                loading={isRemoving}
                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 text-xs self-end sm:self-auto"
              >
                <Trash2 className="w-3.5 h-3.5 me-1" />
                استبعاد
              </Button>
            )}
          </div>
        )
      })}
    </div>
  )
}
