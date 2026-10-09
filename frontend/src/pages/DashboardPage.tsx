import { Link } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AdminNav } from '@/components/layout/AdminNav'
import { Building2, FolderTree, CalendarDays, ArrowLeft, Users, Award } from 'lucide-react'

/**
 * DashboardPage — authenticated dashboard.
 * If user is admin, shows navigation shortcuts to academic entities.
 */
export default function DashboardPage() {
  const { user } = useAuth()
  const roleName = user?.role?.name
  const isAdmin = roleName === 'admin'
  const isSupervisor = roleName === 'supervisor'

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

        {/* Supervisors Directory Banner: Only for Students & Admin/Coordinators */}
        {!isSupervisor && (
          <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 rounded-2xl p-6 sm:p-8 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-700/60 text-blue-100 text-xs font-semibold border border-blue-500/30">
                <Award className="w-3.5 h-3.5 text-teal-300" />
                <span>المرحلة 1.0.4: المشرفون والمجالات الأكاديمية</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black">
                دليل المشرفين الأكاديميين
              </h2>
              <p className="text-sm text-blue-100/90 leading-relaxed">
                استكشف أعضاء الهيئة التدريسية المعتمدين، وتحقق من الطاقة الاستيعابية المتاحة لتسجيل وإشراف المشاريع.
              </p>
            </div>

            <Link
              to="/supervisors"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-sm shadow-sm transition-all shrink-0 active:scale-95"
            >
              <Users className="w-4 h-4 text-blue-700" />
              <span>فتح دليل المشرفين</span>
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
