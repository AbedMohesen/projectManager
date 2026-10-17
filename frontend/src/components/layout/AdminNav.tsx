import { Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  GraduationCap,
  LayoutDashboard,
  Building2,
  FolderTree,
  CalendarDays,
  Users,
  Award,
  LogOut,
  Mail,
  FileText,
  UserX,
  Layers,
  MessageSquare,
  BarChart3,
} from 'lucide-react'
import { clsx } from 'clsx'
import { useAuth } from '@/hooks/useAuth'
import { NotificationBell } from '@/components/notifications/NotificationBell'

export function AdminNav() {
  const { t } = useTranslation()
  const location = useLocation()
  const { user, logoutMutation } = useAuth()

  const roleName = user?.role?.name
  const isSupervisor = roleName === 'supervisor'
  const isAdmin = roleName === 'admin'
  const isCoordinator = roleName === 'coordinator'

  const isStudent = roleName === 'student'

  const navItems = [
    { name: t('nav.dashboard', 'لوحة التحكم'), path: '/dashboard', icon: LayoutDashboard },
    // دليل المشرفين متاح للطلاب والمنسق والإدارة فقط (المشرف لا يحتاجه):
    ...(!isSupervisor
      ? [{ name: t('nav.supervisors', 'دليل المشرفين'), path: '/supervisors', icon: Users }]
      : []),
    // الطالب: روابط فريق العمل والدعوات ومحادثة الفريق والاجتماعات (المرحلة 1.0.6 و 1.2.1 و 1.2.2)
    ...(isStudent
      ? [
          { name: 'فريق العمل', path: '/team', icon: GraduationCap },
          { name: 'الدعوات', path: '/invitations', icon: Mail },
          { name: 'محادثة الفريق', path: '/team/conversation', icon: MessageSquare },
          { name: 'الاجتماعات', path: '/team/meetings', icon: CalendarDays },
        ]
      : []),
    // المشرف يصل مباشرة إلى ملفه الأكاديمي وفرق مشاريعه ومحادثات الفرق والاجتماعات:
    ...(isSupervisor && user?.supervisor_profile_id
      ? [
          { name: 'ملفي الأكاديمي', path: `/supervisors/${user.supervisor_profile_id}`, icon: Award },
          { name: 'فرق المشاريع', path: '/coordinator/teams', icon: Users },
          { name: 'محادثات الفرق', path: '/team/conversation', icon: MessageSquare },
          { name: 'الاجتماعات', path: '/team/meetings', icon: CalendarDays },
        ]
      : []),
    ...(isAdmin
      ? [
          { name: 'لوحة المنسق', path: '/coordinator/dashboard', icon: LayoutDashboard },
          { name: 'التقارير والإحصائيات', path: '/coordinator/reports', icon: BarChart3 },
          { name: 'إدارة الفرق', path: '/coordinator/teams', icon: Users },
          { name: 'قوالب المراحل', path: '/coordinator/stage-templates', icon: Layers },
          { name: 'طلبات القفل الناقص', path: '/coordinator/incomplete-locks', icon: FileText },
          { name: 'الطلاب المعلقون (BR-11)', path: '/coordinator/unassigned', icon: UserX },
          { name: t('academic.faculties', 'الكليات'), path: '/admin/faculties', icon: Building2 },
          { name: t('academic.departments', 'الأقسام'), path: '/admin/departments', icon: FolderTree },
          { name: t('academic.terms', 'الفصول الدراسية'), path: '/admin/academic-terms', icon: CalendarDays },
        ]
      : isCoordinator
      ? [
          { name: 'لوحة المنسق', path: '/coordinator/dashboard', icon: LayoutDashboard },
          { name: 'التقارير والإحصائيات', path: '/coordinator/reports', icon: BarChart3 },
          { name: 'إدارة الفرق', path: '/coordinator/teams', icon: Users },
          { name: 'قوالب المراحل', path: '/coordinator/stage-templates', icon: Layers },
          { name: 'طلبات القفل الناقص', path: '/coordinator/incomplete-locks', icon: FileText },
          { name: 'الطلاب المعلقون (BR-11)', path: '/coordinator/unassigned', icon: UserX },
          { name: t('academic.terms', 'الفصول الدراسية'), path: '/admin/academic-terms', icon: CalendarDays },
        ]
      : []),
  ]

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-8">
            <Link to="/dashboard" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center shadow-xs group-hover:bg-blue-800 transition-colors">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div className="hidden sm:block">
                <span className="font-bold text-slate-900 block leading-tight text-base">
                  {t('app.name')}
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  {t('app.university')}
                </span>
              </div>
            </Link>

            {/* Nav Tabs */}
            <nav className="flex items-center gap-1 sm:gap-2">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.path

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={clsx(
                      'flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-blue-50 text-blue-800 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    )}
                  >
                    <Icon className={clsx('w-4 h-4', isActive ? 'text-blue-700' : 'text-slate-400')} />
                    <span>{item.name}</span>
                  </Link>
                )
              })}
            </nav>
          </div>

          {/* User & Notifications & Logout */}
          <div className="flex items-center gap-3 sm:gap-4">
            <NotificationBell />

            <div className="text-end hidden md:block">
              <span className="text-sm font-semibold text-slate-800 block">
                {user?.name}
              </span>
              <span className="text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-medium inline-block">
                {user?.role?.display_name || user?.role?.name}
              </span>
            </div>

            <button
              onClick={() => logoutMutation.mutate()}
              type="button"
              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
              title={t('auth.logout', 'تسجيل الخروج')}
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
