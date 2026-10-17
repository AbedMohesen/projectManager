import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AdminNav } from '@/components/layout/AdminNav'
import {
  Building2,
  FolderTree,
  CalendarDays,
  ArrowLeft,
  Users,
  Award,
  CheckCircle,
  Clock,
  BookOpen,
  ShieldCheck,
  UserX,
  FileText,
  BarChart3,
  LayoutDashboard,
  Sparkles,
} from 'lucide-react'
import { useMyRegistration, useMyWaitlist } from '@/hooks/useRegistration'
import { useMyTeam } from '@/hooks/useTeam'
import { Badge } from '@/components/ui/Badge'

/**
 * DashboardPage — authenticated dashboard.
 * If user is admin, shows navigation shortcuts to academic entities.
 * If user is student, shows supervisor registration status (Phase 1.0.5) and team status (Phase 1.0.6).
 */
export default function DashboardPage() {
  const { user } = useAuth()
  const roleName = user?.role?.name
  const isAdmin = roleName === 'admin'
  const isSupervisor = roleName === 'supervisor'
  const isStudent = roleName === 'student'

  const { data: myRegistration, isLoading: isLoadingReg } = useMyRegistration()
  const { data: myWaitlist } = useMyWaitlist()
  const { data: myTeam } = useMyTeam()

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AdminNav />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Banner */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                مرحباً بك، {user?.name}
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                منصة إدارة مشاريع التخرج الأكاديمية — {user?.role?.display_name || user?.role?.name}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-700 text-xs font-semibold self-start sm:self-auto">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              الحساب مفعّل ومتصل بنجاح
            </div>
          </div>
        </div>

        {/* ─── Student Registration Card / Banner (Phase 1.0.5) ────────────────── */}
        {isStudent && (
          <div>
            {isLoadingReg ? (
              <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center">
                <div className="w-8 h-8 border-3 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                <p className="text-xs text-slate-500">جارٍ التحقق من حالة التسجيل الأكاديمي...</p>
              </div>
            ) : myRegistration ? (
              <div className="bg-white border-2 border-emerald-500/40 rounded-2xl p-6 sm:p-8 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="success" className="px-3 py-1 font-bold text-xs bg-emerald-100 text-emerald-800 border-emerald-300">
                        <CheckCircle className="w-3.5 h-3.5 me-1 text-emerald-600 inline" />
                        مشرفك الأكاديمي المعتمد
                      </Badge>
                      <span className="text-xs text-slate-500 font-mono">
                        {myRegistration.academic_term?.name || 'الفصل الدراسي النشط'}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                        {myRegistration.supervisor?.user?.name?.replace(/\s*\([^)]*\)/g, '').trim() || 'المشرف الأكاديمي'}
                      </h2>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                        <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                        {myRegistration.supervisor?.user?.department?.name || myRegistration.supervisor?.user?.faculty?.name || 'كلية تكنولوجيا المعلومات'}
                      </p>
                    </div>

                    <div className="text-xs text-slate-600 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>
                        تم اعتماد تسجيلك في:{' '}
                        <strong className="text-slate-800">
                          {new Date(myRegistration.registered_at).toLocaleDateString('ar-EG', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <Link
                      to={`/supervisors/${myRegistration.supervisor_id}`}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-800 text-white hover:bg-blue-900 font-semibold text-xs shadow-xs transition-all"
                    >
                      <span>عرض الملف الأكاديمي</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Phase 1.0.6: Team Formation Status Inside Student Registration */}
                <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/70 p-4 rounded-xl">
                  {myTeam ? (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Users className="w-4 h-4 text-blue-700" />
                        <span className="text-xs font-bold text-slate-900">
                          فريق العمل: {myTeam.name || 'فريق مشروع التخرج'}
                        </span>
                        <Badge
                          variant={myTeam.status === 'locked' ? 'success' : 'info'}
                          className="text-[10px] font-bold"
                        >
                          {myTeam.status === 'locked' ? 'مكتمل ومقفل' : 'قيد التشكيل'}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        الأعضاء: {myTeam.active_members_count} من {myTeam.team_size_limit} طلاب
                        {myTeam.leader_id === user?.id ? ' (أنت قائد الفريق)' : ''}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Users className="w-4 h-4 text-amber-600" />
                        <span className="text-xs font-bold text-slate-900">
                          حالة الفريق:
                        </span>
                        <Badge
                          variant="warning"
                          className="text-[10px] font-bold bg-amber-100 text-amber-900 border-amber-300"
                        >
                          معلّق — بلا فريق (BR-11)
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        لم تنضم لفريق بعد. وفق اللائحة الأكاديمية (BR-11)، لن يتم توزيعك آلياً؛ سارع بإنشاء فريقك أو قبول دعوات زملائك لدى المشرف لتجنب البقاء معلّقاً.
                      </p>
                    </div>
                  )}

                  <Link
                    to="/team"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-300 text-blue-800 font-semibold text-xs transition-all shadow-2xs self-start sm:self-auto"
                  >
                    <span>{myTeam ? 'إدارة الفريق' : 'بدء تشكيل الفريق'}</span>
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : myWaitlist ? (
              <div className="bg-amber-50/80 border-2 border-amber-300 rounded-2xl p-6 sm:p-8 shadow-sm">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <Badge variant="warning" className="px-3 py-1 font-bold text-xs bg-amber-100 text-amber-900 border-amber-300">
                      <Clock className="w-3.5 h-3.5 me-1 text-amber-600 inline" />
                      قيد الانتظار (Waitlist)
                    </Badge>
                    <h2 className="text-lg sm:text-xl font-bold text-amber-950">
                      طلبك قيد الانتظار لدى: {myWaitlist.supervisor?.user?.name?.replace(/\s*\([^)]*\)/g, '').trim()}
                    </h2>
                    <p className="text-xs text-amber-800 leading-relaxed">
                      المقاعد كانت مكتملة عند تسجيلك، وسيتم تصعيدك تلقائياً عند شواغر مقاعد أو مراجعة منسق القسم.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Link
                      to={`/supervisors/${myWaitlist.supervisor_id}`}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-800 text-white hover:bg-amber-900 font-semibold text-xs"
                    >
                      <span>متابعة الملف</span>
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to="/supervisors"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 font-semibold text-xs"
                    >
                      <span>تصفح مشرفين بدلاء</span>
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-700/60 text-blue-100 text-xs font-semibold border border-blue-500/30">
                    <Award className="w-3.5 h-3.5 text-teal-300" />
                    <span>المرحلة 1.0.5: التسجيل لدى المشرفين الأكاديميين</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black">
                    اختر مشرفك الأكاديمي لمشروع التخرج
                  </h2>
                  <p className="text-sm text-blue-100/90 leading-relaxed">
                    استكشف أعضاء الهيئة التدريسية المعتمدين وسجل لدى مشرفك قبل اكتمال السعة الاستيعابية للمقاعد.
                  </p>
                </div>

                <Link
                  to="/supervisors"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-sm shadow-sm transition-all shrink-0 active:scale-95"
                >
                  <Users className="w-4 h-4 text-blue-700" />
                  <span>فتح دليل المشرفين والتسجيل</span>
                  <ArrowLeft className="w-4 h-4 text-blue-700" />
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Directory Banner for Admins/Coordinators */}
        {(isAdmin || roleName === 'coordinator') && (
          <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-700/60 text-blue-100 text-xs font-semibold border border-blue-500/30">
                <Award className="w-3.5 h-3.5 text-teal-300" />
                <span>المشرفون والطاقات الاستيعابية</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black">
                دليل المشرفين وإدارة السعات
              </h2>
              <p className="text-sm text-blue-100/90 leading-relaxed">
                استعراض ومتابعة سعات المشرفين الأكاديميين وضبط الطاقات الاستيعابية لمشاريع التخرج.
              </p>
            </div>

            <Link
              to="/supervisors"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-sm shadow-sm transition-all shrink-0 active:scale-95"
            >
              <Users className="w-4 h-4 text-blue-700" />
              <span>إدارة دليل المشرفين</span>
              <ArrowLeft className="w-4 h-4 text-blue-700" />
            </Link>
          </div>
        )}

        {/* Supervisor's Own Academic Profile Banner */}
        {isSupervisor && (
          <div className="bg-gradient-to-r from-teal-900 via-teal-800 to-blue-900 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-700/60 text-teal-100 text-xs font-semibold border border-teal-500/30">
                <Award className="w-3.5 h-3.5 text-teal-300" />
                <span>الملف الأكاديمي للمشرف</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black">
                إدارة ملفك الأكاديمي وسعة التسجيل
              </h2>
              <p className="text-sm text-teal-100/90 leading-relaxed">
                تحكم في نبذتك التعريفية، وتابع حالة استقبال طلبات التسجيل، واطلع على الطاقة الاستيعابية المعتمدة لمشاريع التخرج.
              </p>
            </div>

            {user?.supervisor_profile_id && (
              <Link
                to={`/supervisors/${user.supervisor_profile_id}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-teal-900 hover:bg-teal-50 font-bold text-sm shadow-sm transition-all shrink-0 active:scale-95"
              >
                <Award className="w-4 h-4 text-teal-700" />
                <span>عرض وتعديل ملفي الأكاديمي</span>
                <ArrowLeft className="w-4 h-4 text-teal-700" />
              </Link>
            )}
          </div>
        )}

        {/* Phase 1.2.4: Coordinator Analytics Dashboard & Reports (FR-30, FR-30أ, FR-30ج) */}
        {(isAdmin || roleName === 'coordinator') && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 uppercase mb-0.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>التحليلات والمؤشرات الأكاديمية (المرحلة 1.2.4)</span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">
                  مركز تحليلات وتقارير مشاريع التخرج (FR-30)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  مؤشرات التقدم، نسب الإنجاز، توزيع السعات، والأداء المستخرج مباشرة من الجداول المادية (Materialized Views).
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {/* Coordinator Analytics Dashboard */}
              <Link
                to="/coordinator/dashboard"
                className="group bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <LayoutDashboard className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                    لوحة تحكم منسق الكلية
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    بطاقات المؤشرات القياسية (KPIs)، مؤشرات السعة الاستيعابية، ونظرة عامة فورية على أداء الفرق الأكاديمية.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 mt-6 pt-4 border-t border-slate-100">
                  <span>فتح لوحة تحكم المنسق</span>
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Reports & Analytics */}
              <Link
                to="/coordinator/reports"
                className="group bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    منظومة التقارير والتحليلات (FR-30)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    جداول ورسوم بيانية مفصلة: التقدم، التوزيع، الأداء والدرجات، والنشاط الأكاديمي مع فلترة متقدمة وتحديث مادي.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 mt-6 pt-4 border-t border-slate-100">
                  <span>استعراض التقارير التفصيلية</span>
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                </div>
              </Link>
            </div>
          </div>
        )}

        {/* Phase 1.0.7: Coordinator Team Management & Locking Quick Actions */}
        {(isAdmin || roleName === 'coordinator') && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  إدارة وقفل فرق المشاريع (المرحلة 1.0.7)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  إجراءات المنسق الأكاديمي: فك القفل الاستثنائي، البت في طلبات الفرق الناقصة، والتسكين اليدوي للطلبة المعلقين.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Coordinator Teams Card */}
              <Link
                to="/coordinator/teams"
                className="group bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <Users className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                    إدارة وتسكين الفرق
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    استعراض جميع الفرق وحالاتها، فك القفل الاستثنائي مع التسجيل الرقابي (Audit Log)، ونقل الفرق لمشرفين بدلاء.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 mt-6 pt-4 border-t border-slate-100">
                  <span>الانتقال لإدارة الفرق</span>
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Incomplete Lock Requests Card */}
              <Link
                to="/coordinator/incomplete-locks"
                className="group bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-4 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                    <FileText className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                    طلبات قفل الفرق الناقصة
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    مراجعة طلبات المشرفين لقفل الفرق غير المكتملة (FR-16أ، US-013)، والاعتماد أو الرفض المسبب وفق BR-11.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 mt-6 pt-4 border-t border-slate-100">
                  <span>مراجعة الطلبات</span>
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Unassigned Students Card (BR-11) */}
              <Link
                to="/coordinator/unassigned"
                className="group bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center mb-4 group-hover:bg-rose-600 group-hover:text-white transition-colors">
                    <UserX className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-rose-700 transition-colors">
                    الطلبة المعلقين (بلا فريق)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    إدارة قائمة الطلبة غير المنضمين لفرق (BR-11)، مع إمكانية التسكين اليدوي المباشر في الفرق قيد التشكيل.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 mt-6 pt-4 border-t border-slate-100">
                  <span>التسكين اليدوي للطلبة</span>
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                </div>
              </Link>
            </div>
          </div>
        )}

        {/* Admin Academic Structure Quick Actions */}
        {isAdmin && (
          <div>
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              إدارة الهيكل الأكاديمي (المرحلة 1.0.3)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Faculties Card */}
              <Link
                to="/admin/faculties"
                className="group bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                    إدارة الكليات
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    إضافة وتعديل الكليات الجامعية، رموزها الأكاديمية، والتحكم بحالات تفعيلها.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 mt-6 pt-4 border-t border-slate-100">
                  <span>الانتقال لإدارة الكليات</span>
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Departments Card */}
              <Link
                to="/admin/departments"
                className="group bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <FolderTree className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                    إدارة الأقسام
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    إدارة الأقسام التابعة للكليات، الرموز المركبة، وحالات النشاط.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 mt-6 pt-4 border-t border-slate-100">
                  <span>الانتقال لإدارة الأقسام</span>
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                </div>
              </Link>

              {/* Academic Terms Card */}
              <Link
                to="/admin/academic-terms"
                className="group bg-white p-6 rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <CalendarDays className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                    الفصول الدراسية
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    إدارة فترات الفصول، حجم الفرق المعتمد، ونوافذ التسجيل وتشكيل الفرق.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-700 mt-6 pt-4 border-t border-slate-100">
                  <span>الانتقال لإدارة الفصول</span>
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" />
                </div>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
