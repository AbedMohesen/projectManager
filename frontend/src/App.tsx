import { useTranslation } from 'react-i18next'
import { GraduationCap, ShieldCheck, Database, Layers, CheckCircle2, Globe2 } from 'lucide-react'

export default function App() {
  const { t, i18n } = useTranslation()

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'ar' ? 'en' : 'ar'
    i18n.changeLanguage(nextLang)
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Top Academic Navigation Bar */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 shadow-xs sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-800 text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-tight">
                {t('app.name')}
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                {t('app.university')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={toggleLanguage}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              <Globe2 className="w-4 h-4 text-slate-500" />
              <span>{i18n.language === 'ar' ? 'English' : 'العربية'}</span>
            </button>
            <div className="h-4 w-px bg-slate-200" />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              المرحلة 1.0.1: جاهز
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10">
        <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-xs mb-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 mb-4">
              <Layers className="w-3.5 h-3.5" />
              منظومة التأسيس الهندسي الأكاديمي v1.3
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">
              منصة مشاريع التخرج الجامعية — نموذج "التجمع حول المشرف أولاً"
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              تم تأسيس البنية التحتية البرمجية للمشروع وفق المعمارية المؤسسية المعتمدة (Laravel 11 REST API + React 18 TypeScript + PostgreSQL 16 + Redis) مع الالتزام الكامل بمنظومة التصميم الأكاديمية والهوية المؤسسية للجامعة الإسلامية بغزة.
            </p>
          </div>

          {/* Architecture Status Badges */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2.5 text-blue-800 font-semibold text-sm mb-1">
                <Database className="w-4 h-4" />
                قاعدة البيانات والحماية
              </div>
              <p className="text-xs text-slate-600">
                PostgreSQL 16 مع 29 جدولاً و Row-Level Locking لمنع تجاوز سعة المشرفين.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2.5 text-teal-700 font-semibold text-sm mb-1">
                <ShieldCheck className="w-4 h-4" />
                عقد الـ API والمصادقة
              </div>
              <p className="text-xs text-slate-600">
                OpenAPI 3.1 موثق بالكامل مع Sanctum Token Authentication ومطابقة الـ Nullable.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2.5 text-emerald-700 font-semibold text-sm mb-1">
                <CheckCircle2 className="w-4 h-4" />
                الواجهة ومنظومة التصميم
              </div>
              <p className="text-xs text-slate-600">
                React 18 + Vite + TailwindCSS بهوية أكاديمية وخط IBM Plex Sans Arabic ودعم RTL.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <p>منصة مشاريع التخرج الأكاديمية — تم تأسيس البنية وفق وثيقة المتطلبات SRS 1.3</p>
      </footer>
    </div>
  )
}
