import { useNavigate } from 'react-router-dom'
import { Award, BookOpen, ChevronLeft, Mail, Users } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Tag } from '@/components/ui/Tag'
import type { SupervisorProfile } from '@/types/supervisor'

export interface SupervisorCardProps {
  profile: SupervisorProfile
  onTagClick?: (tagId: number) => void
  selectedTagId?: number
}

export function SupervisorCard({ profile, onTagClick, selectedTagId }: SupervisorCardProps) {
  const navigate = useNavigate()
  const user = profile.user

  // Clean display name by stripping parenthetical notes e.g. "(أستاذ الذكاء الاصطناعي)"
  const displayName = user?.name
    ? user.name.replace(/\s*\([^)]*\)/g, '').trim()
    : 'مشرف أكاديمي'

  // Get initial letters for avatar
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('') || 'مش'

  return (
    <Card
      variant="default"
      className="group flex flex-col justify-between border-slate-200 hover:border-blue-300 hover:shadow-md transition-all duration-200 bg-white"
    >
      <CardContent className="p-6">
        {/* Top Header: Avatar + Name + Status */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-700 to-blue-900 text-white flex items-center justify-center font-bold text-base shadow-sm shrink-0">
              {initials}
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-800 transition-colors">
                {displayName}
              </h3>
              <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mt-0.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                {user?.department?.name || user?.faculty?.name || 'كلية تكنولوجيا المعلومات'}
              </p>
            </div>
          </div>

          <Badge
            variant={profile.is_accepting_registrations ? 'success' : 'danger'}
            dot
            className="shrink-0 text-xs font-semibold"
          >
            {profile.is_accepting_registrations ? 'متاح للتسجيل' : 'التسجيل مغلق'}
          </Badge>
        </div>

        {/* Bio Preview */}
        {profile.bio && (
          <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed mb-4">
            {profile.bio}
          </p>
        )}

        {/* Capacity Indicator (card-supervisor design token) */}
        <div className="mb-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
          <div className="flex items-center justify-between text-xs font-medium mb-1.5">
            <span className="text-slate-600 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-blue-700" />
              الطاقة الاستيعابية للطلاب
            </span>
            <span className="text-blue-800 font-bold">{profile.capacity} طلاب</span>
          </div>
          <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
            <div
              className="bg-blue-800 h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.min(profile.capacity * 8, 100)}%` }}
            />
          </div>
        </div>

        {/* Research Domain Tags */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-teal-600" />
            مجالات الإشراف والاهتمام
          </div>
          <div className="flex flex-wrap gap-1.5">
            {profile.tags && profile.tags.length > 0 ? (
              profile.tags.map((tag) => (
                <Tag
                  key={tag.id}
                  variant="teal"
                  size="sm"
                  selected={selectedTagId === tag.id}
                  onClick={() => onTagClick?.(tag.id)}
                  className="cursor-pointer"
                >
                  {tag.name}
                </Tag>
              ))
            ) : (
              <span className="text-xs text-slate-400 italic">لا توجد وسوم مضافة بعد</span>
            )}
          </div>
        </div>
      </CardContent>

      {/* Card Footer: Action Button */}
      <div className="p-4 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between">
        {user?.university_email && (
          <span className="text-xs text-slate-500 font-mono flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-slate-400" />
            {user.university_email}
          </span>
        )}
        <Button
          variant="outline"
          size="sm"
          className="ms-auto text-blue-800 border-blue-200 hover:bg-blue-50 font-semibold"
          onClick={() => navigate(`/supervisors/${profile.id}`)}
        >
          <span>عرض الملف</span>
          <ChevronLeft className="w-4 h-4 me-1 rtl:rotate-0" />
        </Button>
      </div>
    </Card>
  )
}
