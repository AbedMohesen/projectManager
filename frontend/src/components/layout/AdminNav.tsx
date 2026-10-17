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
  FileSpreadsheet,
  UserX,
  Layers,
  MessageSquare,
  BarChart3,
  BookOpen,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { clsx } from 'clsx'
import { useAuth } from '@/hooks/useAuth'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { useState, useRef, useEffect } from 'react'

type NavLinkItem = {
  type: 'link'
  name: string
  path: string
  icon: LucideIcon
}

type NavGroupItem = {
  name: string
  path: string
  icon: LucideIcon
  description?: string
  badge?: string
}

type NavGroup = {
  type: 'group'
  name: string
  icon: LucideIcon
  items: NavGroupItem[]
}

type NavEntry = NavLinkItem | NavGroup

export function AdminNav() {
  const { t } = useTranslation()
  const location = useLocation()
  const { user, logoutMutation } = useAuth()

  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const navRef = useRef<HTMLDivElement>(null)

  const roleName = user?.role?.name
  const isSupervisor = roleName === 'supervisor'
  const isAdmin = roleName === 'admin'
  const isCoordinator = roleName === 'coordinator'
  const isStudent = roleName === 'student'

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null)
      }
    }
    document.addEventListener('pointerdown', handleClickOutside)
    return () => {
      document.removeEventListener('pointerdown', handleClickOutside)
    }
  }, [])

  // Reset dropdown & mobile drawer on route change
  const [prevPath, setPrevPath] = useState(location.pathname)
  if (prevPath !== location.pathname) {
    setPrevPath(location.pathname)
    setOpenDropdown(null)
    setMobileOpen(false)
  }

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null)
        setMobileOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const isLinkActive = (path: string) => {
    if (path === '/dashboard') {
      return location.pathname === '/dashboard'
    }
    return location.pathname === path || location.pathname.startsWith(path + '/')
  }

  const isGroupActive = (group: NavGroup) => {
    return group.items.some((child) => isLinkActive(child.path))
  }

  // Navigation Items by Role with Clean Categorized Grouping
  const navEntries: NavEntry[] = [
    // 1. Dashboard (Direct Link for all roles)
    {
      type: 'link',
      name: t('nav.dashboard', 'لوحة التحكم'),
      path: '/dashboard',
      icon: LayoutDashboard,
    },

    // ─── ADMIN: Streamlined into 2 direct links + 2 dropdowns ───
    ...(isAdmin
      ? [
          {
            type: 'group' as const,
            name: 'التقارير والتصدير',
            icon: BarChart3,
            items: [
              {
                name: 'التقارير والإحصائيات التحليلية',
                path: '/coordinator/reports',
                icon: BarChart3,
                description: 'مؤشرات الإنجاز، توزيع المشرفين، وأداء الفرق',
              },
              {
                name: 'تصدير كشوف الدرجات الرسمية',
                path: '/coordinator/exports/grades',
                icon: FileSpreadsheet,
                description: 'تصدير الدرجات الرقمية المعتمدة بصيغة Excel أو PDF',
                badge: 'Excel + PDF',
              },
              {
                name: 'تصدير القوائم النهائية والتسكين',
                path: '/coordinator/exports/final-lists',
                icon: FileText,
                description: 'كشوف الفرق المقفلة وتوزيع الطلاب وسعات المشرفين',
                badge: 'Excel + PDF',
              },
            ],
          },
          {
            type: 'group' as const,
            name: 'إدارة المشاريع والفرق',
            icon: Users,
            items: [
              {
                name: 'لوحة تحكم المنسق',
                path: '/coordinator/dashboard',
                icon: LayoutDashboard,
                description: 'مؤشرات الإنجاز، السعات الأكاديمية، والتحليلات',
              },
              {
                name: 'فرق المشاريع وتسكينها',
                path: '/coordinator/teams',
                icon: Users,
                description: 'استعراض الفرق، فك القفل الاستثنائي، ونقل الفرق',
              },
              {
                name: 'قوالب المراحل والتقييم',
                path: '/coordinator/stage-templates',
                icon: Layers,
                description: 'إعداد المراحل الأكاديمية ونسب الأوزان والتسليمات',
              },
              {
                name: 'طلبات القفل الناقص',
                path: '/coordinator/incomplete-locks',
                icon: FileText,
                description: 'مراجعة واعتماد طلبات قفل الفرق غير المكتملة',
              },
              {
                name: 'الطلاب المعلقون (BR-11)',
                path: '/coordinator/unassigned',
                icon: UserX,
                description: 'حصر وتسكين الطلبة غير المنضمين لفرق في المشاريع',
              },
            ],
          },
          {
            type: 'group' as const,
            name: 'الهيكل الأكاديمي',
            icon: Building2,
            items: [
              {
                name: t('academic.faculties', 'الكليات الجامعية'),
                path: '/admin/faculties',
                icon: Building2,
                description: 'إضافة وتعديل الكليات الأكاديمية وحالات تفعيلها',
              },
              {
                name: t('academic.departments', 'الأقسام الأكاديمية'),
                path: '/admin/departments',
                icon: FolderTree,
                description: 'إدارة الأقسام التابعة للكليات والرموز المركبة',
              },
              {
                name: t('academic.terms', 'الفصول الدراسية'),
                path: '/admin/academic-terms',
                icon: CalendarDays,
                description: 'فترات التسجيل، حجم الفرق، ونوافذ التشكيل',
              },
              {
                name: t('nav.supervisors', 'دليل المشرفين والسعات'),
                path: '/supervisors',
                icon: Award,
                description: 'استعراض الهيئة التدريسية وضبط الطاقات الاستيعابية',
              },
            ],
          },
        ]
      : []),

    // ─── COORDINATOR: Streamlined into 2 direct links + 2 dropdowns ───
    ...(isCoordinator
      ? [
          {
            type: 'group' as const,
            name: 'التقارير والتصدير',
            icon: BarChart3,
            items: [
              {
                name: 'التقارير والإحصائيات التحليلية',
                path: '/coordinator/reports',
                icon: BarChart3,
                description: 'مؤشرات الإنجاز، توزيع المشرفين، وأداء الفرق',
              },
              {
                name: 'تصدير كشوف الدرجات الرسمية',
                path: '/coordinator/exports/grades',
                icon: FileSpreadsheet,
                description: 'تصدير الدرجات الرقمية المعتمدة بصيغة Excel أو PDF',
                badge: 'Excel + PDF',
              },
              {
                name: 'تصدير القوائم النهائية والتسكين',
                path: '/coordinator/exports/final-lists',
                icon: FileText,
                description: 'كشوف الفرق المقفلة وتوزيع الطلاب وسعات المشرفين',
                badge: 'Excel + PDF',
              },
            ],
          },
          {
            type: 'group' as const,
            name: 'إدارة المشاريع والفرق',
            icon: Users,
            items: [
              {
                name: 'لوحة تحكم المنسق',
                path: '/coordinator/dashboard',
                icon: LayoutDashboard,
                description: 'مؤشرات الإنجاز، السعات الأكاديمية، والتحليلات',
              },
              {
                name: 'فرق المشاريع وتسكينها',
                path: '/coordinator/teams',
                icon: Users,
                description: 'استعراض الفرق وإجراءات فك القفل الاستثنائي',
              },
              {
                name: 'قوالب المراحل والتقييم',
                path: '/coordinator/stage-templates',
                icon: Layers,
                description: 'إعداد المراحل الأكاديمية ونسب الأوزان والتسليمات',
              },
              {
                name: 'طلبات القفل الناقص',
                path: '/coordinator/incomplete-locks',
                icon: FileText,
                description: 'مراجعة طلبات قفل الفرق غير المكتملة واعتمادها',
              },
              {
                name: 'الطلاب المعلقون (BR-11)',
                path: '/coordinator/unassigned',
                icon: UserX,
                description: 'حصر وتسكين الطلبة غير المنضمين لفرق',
              },
            ],
          },
          {
            type: 'group' as const,
            name: 'الشؤون الأكاديمية',
            icon: CalendarDays,
            items: [
              {
                name: t('nav.supervisors', 'دليل المشرفين والسعات'),
                path: '/supervisors',
                icon: Award,
                description: 'استعراض أعضاء هيئة التدريس وسعاتهم المعتمدة',
              },
              {
                name: t('academic.terms', 'الفصول الدراسية'),
                path: '/admin/academic-terms',
                icon: CalendarDays,
                description: 'متابعة فترات ونوافذ الفصول الدراسية وحجم الفرق',
              },
            ],
          },
        ]
      : []),

    // ─── SUPERVISOR: Academic Profile + Teams & Meetings Dropdown ───
    ...(isSupervisor
      ? [
          ...(user?.supervisor_profile_id
            ? [
                {
                  type: 'link' as const,
                  name: 'ملفي الأكاديمي',
                  path: `/supervisors/${user.supervisor_profile_id}`,
                  icon: Award,
                },
              ]
            : []),
          {
            type: 'group' as const,
            name: 'متابعة المشاريع والفرق',
            icon: Users,
            items: [
              {
                name: 'فرق المشاريع',
                path: '/coordinator/teams',
                icon: Users,
                description: 'استعراض الفرق المكلف بالإشراف عليها وحالاتها',
              },
              {
                name: 'محادثات الفرق',
                path: '/team/conversation',
                icon: MessageSquare,
                description: 'غرف التواصل المباشر مع أعضاء الفرق',
              },
              {
                name: 'الاجتماعات والمحاضر',
                path: '/team/meetings',
                icon: CalendarDays,
                description: 'جدولة الاجتماعات الدورية وتوثيق المحاضر',
              },
            ],
          },
        ]
      : []),

    // ─── STUDENT: Supervisors Directory + Team & Collaboration Dropdown ───
    ...(isStudent
      ? [
          {
            type: 'link' as const,
            name: t('nav.supervisors', 'دليل المشرفين'),
            path: '/supervisors',
            icon: Award,
          },
          {
            type: 'group' as const,
            name: 'مشروعي وفريقي',
            icon: GraduationCap,
            items: [
              {
                name: 'فريق العمل',
                path: '/team',
                icon: GraduationCap,
                description: 'إدارة تشكيل الفريق والطلبة وحالة القفل',
              },
              {
                name: 'الدعوات',
                path: '/invitations',
                icon: Mail,
                description: 'الدعوات المرسلة والمستلمة للانضمام للفرق',
              },
              {
                name: 'محادثة الفريق',
                path: '/team/conversation',
                icon: MessageSquare,
                description: 'المراسلة اللحظية مع المشرف وزملائك بالفريق',
              },
              {
                name: 'الاجتماعات والمحاضر',
                path: '/team/meetings',
                icon: CalendarDays,
                description: 'مواعيد الاجتماعات ومحاضر الجلسات المعتمدة',
              },
            ],
          },
        ]
      : []),
  ]

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16" ref={navRef}>
          {/* Logo & Desktop Nav */}
          <div className="flex items-center gap-6 xl:gap-8">
            <Link to="/dashboard" className="flex items-center gap-3 group shrink-0">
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

            {/* Desktop Navigation Items */}
            <nav className="hidden lg:flex items-center gap-1.5">
              {navEntries.map((entry) => {
                if (entry.type === 'link') {
                  const Icon = entry.icon
                  const isActive = isLinkActive(entry.path)

                  return (
                    <Link
                      key={entry.path}
                      to={entry.path}
                      className={clsx(
                        'flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all',
                        isActive
                          ? 'bg-blue-50 text-blue-800 font-bold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      )}
                    >
                      <Icon className={clsx('w-4 h-4', isActive ? 'text-blue-700' : 'text-slate-400')} />
                      <span>{entry.name}</span>
                    </Link>
                  )
                }

                // Dropdown Group
                const group = entry
                const GroupIcon = group.icon
                const isActive = isGroupActive(group)
                const isOpen = openDropdown === group.name

                return (
                  <div key={group.name} className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(isOpen ? null : group.name)}
                      className={clsx(
                        'flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer',
                        isActive || isOpen
                          ? 'bg-blue-50 text-blue-800 font-bold shadow-2xs ring-1 ring-blue-200/60'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      )}
                      aria-expanded={isOpen}
                      aria-haspopup="true"
                    >
                      <GroupIcon
                        className={clsx(
                          'w-4 h-4',
                          isActive || isOpen ? 'text-blue-700' : 'text-slate-400'
                        )}
                      />
                      <span>{group.name}</span>
                      <ChevronDown
                        className={clsx(
                          'w-3.5 h-3.5 transition-transform duration-200',
                          isOpen ? 'rotate-180 text-blue-700' : 'text-slate-400',
                          isActive && !isOpen ? 'text-blue-700' : ''
                        )}
                      />
                      {isActive && !isOpen && (
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-700 ms-0.5" />
                      )}
                    </button>

                    {/* Dropdown Menu Popover */}
                    {isOpen && (
                      <div className="absolute top-full start-0 mt-2 w-80 rounded-2xl bg-white shadow-xl ring-1 ring-slate-900/5 border border-slate-100 p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                        <div className="px-3 py-2 border-b border-slate-100 mb-1 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                            {group.name}
                          </span>
                          <span className="text-[10px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-semibold">
                            {group.items.length} عناصر
                          </span>
                        </div>
                        <div className="space-y-1">
                          {group.items.map((subItem) => {
                            const SubIcon = subItem.icon
                            const isSubActive = isLinkActive(subItem.path)
                            return (
                              <Link
                                key={subItem.path}
                                to={subItem.path}
                                onClick={() => setOpenDropdown(null)}
                                className={clsx(
                                  'group/item flex items-start gap-3 p-2.5 rounded-xl transition-all',
                                  isSubActive
                                    ? 'bg-blue-50/90 text-blue-900 font-semibold'
                                    : 'text-slate-700 hover:bg-slate-50 hover:text-blue-700'
                                )}
                              >
                                <div
                                  className={clsx(
                                    'w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors mt-0.5',
                                    isSubActive
                                      ? 'bg-blue-700 text-white shadow-2xs'
                                      : 'bg-slate-100 text-slate-500 group-hover/item:bg-blue-100 group-hover/item:text-blue-700'
                                  )}
                                >
                                  <SubIcon className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm font-semibold block truncate">
                                      {subItem.name}
                                    </span>
                                    {subItem.badge && (
                                      <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded-full">
                                        {subItem.badge}
                                      </span>
                                    )}
                                  </div>
                                  {subItem.description && (
                                    <p className="text-[11px] text-slate-500 font-normal line-clamp-1 mt-0.5 group-hover/item:text-slate-600">
                                      {subItem.description}
                                    </p>
                                  )}
                                </div>
                              </Link>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </nav>
          </div>

          {/* User Profile, Notifications, Logout & Mobile Button */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/guide"
              className={clsx(
                'p-2 rounded-xl transition-colors cursor-pointer',
                location.pathname === '/guide'
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-500 hover:text-blue-700 hover:bg-slate-100'
              )}
              title="دليل الاستخدام والمساعدة الأكاديمية"
            >
              <BookOpen className="w-5 h-5" />
            </Link>

            <NotificationBell />

            <div className="text-end hidden sm:block">
              <span className="text-sm font-semibold text-slate-800 block leading-tight">
                {user?.name}
              </span>
              <span className="text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-medium inline-block mt-0.5">
                {user?.role?.display_name || user?.role?.name}
              </span>
            </div>

            <button
              onClick={() => logoutMutation.mutate()}
              type="button"
              className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
              title={t('auth.logout', 'تسجيل الخروج')}
            >
              <LogOut className="w-5 h-5" />
            </button>

            {/* Mobile Menu Toggle Button */}
            <button
              onClick={() => setMobileOpen(true)}
              type="button"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer ms-1"
              aria-label="فتح القائمة الرئيسية"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* ─── Mobile Drawer ────────────────────────────────────────── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
          />

          {/* Drawer container */}
          <div className="fixed inset-y-0 start-0 w-full max-w-xs bg-white shadow-2xl p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center shadow-xs">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 block leading-tight text-sm">
                      {t('app.name')}
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {t('app.university')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  aria-label="إغلاق القائمة"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* User details banner */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0">
                  {user?.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <span className="text-sm font-bold text-slate-800 block truncate">
                    {user?.name}
                  </span>
                  <span className="text-[11px] text-blue-700 font-medium">
                    {user?.role?.display_name || user?.role?.name}
                  </span>
                </div>
              </div>

              {/* Navigation items */}
              <div className="space-y-4">
                {navEntries.map((entry) => {
                  if (entry.type === 'link') {
                    const Icon = entry.icon
                    const isActive = isLinkActive(entry.path)
                    return (
                      <Link
                        key={entry.path}
                        to={entry.path}
                        onClick={() => setMobileOpen(false)}
                        className={clsx(
                          'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors',
                          isActive
                            ? 'bg-blue-50 text-blue-800'
                            : 'text-slate-700 hover:bg-slate-100'
                        )}
                      >
                        <Icon className={clsx('w-4 h-4', isActive ? 'text-blue-700' : 'text-slate-400')} />
                        <span>{entry.name}</span>
                      </Link>
                    )
                  }

                  // Group
                  const group = entry
                  return (
                    <div key={group.name} className="space-y-1">
                      <div className="px-3.5 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        {group.name}
                      </div>
                      <div className="space-y-1 ps-2">
                        {group.items.map((subItem) => {
                          const SubIcon = subItem.icon
                          const isSubActive = isLinkActive(subItem.path)
                          return (
                            <Link
                              key={subItem.path}
                              to={subItem.path}
                              onClick={() => setMobileOpen(false)}
                              className={clsx(
                                'flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-colors',
                                isSubActive
                                  ? 'bg-blue-50 text-blue-800'
                                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                              )}
                            >
                              <SubIcon
                                className={clsx(
                                  'w-4 h-4 shrink-0',
                                  isSubActive ? 'text-blue-700' : 'text-slate-400'
                                )}
                              />
                              <span className="truncate">{subItem.name}</span>
                            </Link>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Logout at bottom of drawer */}
            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => logoutMutation.mutate()}
                className="w-full flex items-center justify-center gap-2 p-2.5 text-rose-600 hover:bg-rose-50 rounded-xl font-bold text-sm transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t('auth.logout', 'تسجيل الخروج')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

