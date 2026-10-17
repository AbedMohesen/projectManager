import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  GraduationCap,
  Award,
  Users,
  ShieldCheck,
  Search,
  ExternalLink,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  Clock,
  Layers,
  MessageSquare,
  Sparkles,
} from 'lucide-react'
import { AdminNav } from '@/components/layout/AdminNav'
import { useAuth } from '@/hooks/useAuth'

type RoleTab = 'student' | 'supervisor' | 'coordinator' | 'admin'

interface GuideSection {
  id: string
  title: string
  icon: any
  summary: string
  steps: string[]
  link?: { text: string; url: string }
}

export default function UserGuidePage() {
  const { user } = useAuth()
  const roleName = user?.role?.name || 'student'

  const defaultTab: RoleTab =
    roleName === 'admin'
      ? 'admin'
      : roleName === 'coordinator'
        ? 'coordinator'
        : roleName === 'supervisor'
          ? 'supervisor'
          : 'student'

  const [activeTab, setActiveTab] = useState<RoleTab>(defaultTab)
  const [searchQuery, setSearchQuery] = useState('')
  const [openSectionId, setOpenSectionId] = useState<string | null>(null)

  const studentSections: GuideSection[] = [
    {
      id: 'st-1',
      title: 'اختيار المشرف الأكاديمي والتسجيل معه',
      icon: Award,
      summary: 'البحث عن المشرف المناسب في دليل المشرفين والتسجيل أو الانضمام لقائمة الانتظار.',
      steps: [
        'افتح صفحة "دليل المشرفين" من القائمة.',
        'استخدم حقل البحث أو تصفية الوسوم لتحديد مجالات اهتمام المشرف.',
        'اضغط على زر "تسجيل مع المشرف" إذا كانت السعة شاغرة.',
        'في حال اكتمال السعة، سينضم حسابك تلقائياً إلى قائمة الانتظار.',
      ],
      link: { text: 'الانتقال إلى دليل المشرفين', url: '/supervisors' },
    },
    {
      id: 'st-2',
      title: 'تشكيل فريق المشروع ودعوة الزملاء',
      icon: Users,
      summary: 'إنشاء الفريق وتسميته ودعوة الطلبة المسجلين مع نفس المشرف حتى اكتمال النصاب.',
      steps: [
        'انتقل إلى صفحة "فريقي" واضغط على "إنشاء فريق جديد".',
        'حدد اسم المشروع ووصفه المختصر، وستصبح قائداً وعضواً في الفريق.',
        'أرسل دعوات انضمام للزملاء المسجلين مع نفس المشرف الأكاديمي.',
        'عند وصول الفريق للحد الأقصى، يُقفل الفريق تلقائياً لحفظ الاستقرار الأكاديمي.',
      ],
      link: { text: 'الانتقال إلى صفحة فريقي', url: '/teams/my' },
    },
    {
      id: 'st-3',
      title: 'رفع التسليمات ومتابعة طلبات التعديل',
      icon: Layers,
      summary: 'رفع تقارير المراحل بصيغة PDF أو روابط خارجية، وتعديلها في حال وجود ملاحظات.',
      steps: [
        'افتح صفحة "مراحل المشروع" واستعرض المرحلة المستحقة.',
        'ارفع ملف التقرير بصيغة PDF أو أرفق رابط مستودع المشروع.',
        'في حال طلب المشرف تعديلاً، ستظهر لك ملاحظاته ويمكنك رفع تسليم جديد لحل الملاحظة.',
        'تحفظ المنصة نسختين من كل تسليم مع تنظيف النسخ القديمة تلقائياً.',
      ],
    },
    {
      id: 'st-4',
      title: 'الجلسات الإشرافية والمحادثة الفورية',
      icon: MessageSquare,
      summary: 'متابعة مواعيد الاجتماعات ومحاضر الجلسات والتواصل المباشر مع المشرف.',
      steps: [
        'استعرض الاجتماعات المجدولة واطلع على محضر الاجتماع المعتمد والمهام المنبثقة.',
        'استخدم نافذة المحادثة الفورية للتواصل السريع مع المشرف وأعضاء الفريق.',
      ],
      link: { text: 'الانتقال إلى الاجتماعات', url: '/meetings' },
    },
  ]

  const supervisorSections: GuideSection[] = [
    {
      id: 'sp-1',
      title: 'إعداد الملف الأكاديمي والتحكم بالسعة',
      icon: Award,
      summary: 'ضبط النبذة التعريفية، الوسوم البحثية، وحالة استقبال الطلبة.',
      steps: [
        'ادخل إلى "ملفي الأكاديمي" لتعديل السيرة الذاتية والاهتمامات البحثية.',
        'تحكم بخيار "استقبال تسجيلات جديدة" لفتح أو إغلاق التسجيل.',
        'اطلع على السعة الاستيعابية المتبقية وتاريخ تعديلات السعة المعتمدة.',
      ],
    },
    {
      id: 'sp-2',
      title: 'متابعة الفرق وطلب القفل الاستثنائي',
      icon: Users,
      summary: 'إدارة الفرق ورفع طلبات القفل الناقص في حال تعذر إكمال النصاب الطلابي.',
      steps: [
        'استعرض الفرق التابعة لك وأعضاء كل فريق وحالة التشكيل.',
        'إذا انتهت فترة التشكيل وكان هناك نقص مبرر في عدد الأعضاء، اضغط على "طلب قفل ناقص".',
        'اكتب مبرراً أكاديمياً واضحاً، وسيقوم المنسق بمراجعة واعتماد الطلب.',
      ],
      link: { text: 'الانتقال إلى فرق المشاريع', url: '/coordinator/teams' },
    },
    {
      id: 'sp-3',
      title: 'مراجعة التسليمات ورصد التقييمات',
      icon: ShieldCheck,
      summary: 'تحميل ملفات الطلاب، طلب التعديلات، ورصد الدرجات الرقمية أو نتائج الاجتياز.',
      steps: [
        'استعرض تسليم المرحلة وافحص ملف PDF المحمي أو الرابط الخارجي.',
        'في حال وجود ملاحظات، اضغط "طلب تعديل" مع تدوين الملاحظات الإلزامية.',
        'لرصد الدرجة، ادخل على التقييم ورصد الدرجة الرقمية (0-100) مع ملاحظات التقييم.',
        'اختر حفظ كمسودة أو اعتماد ونشر النتيجة للطلبة.',
      ],
    },
    {
      id: 'sp-4',
      title: 'إدارة الجلسات الإشرافية والمحاضر الرسمية',
      icon: Clock,
      summary: 'جدولة الاجتماعات وتوثيق محاضر الجلسات والمهام الموزعة على الطلبة.',
      steps: [
        'اضغط على "جدولة اجتماع جديد" وحدد الموعد والقاعة أو الرابط.',
        'بعد انعقاد الجلسة، حرر محضر الاجتماع وحدد المهام والتكاليف المنبثقة.',
        'اعتمد المحضر ليتم حفظه كوثيقة رسمية ومشاركته مع أعضاء الفريق.',
      ],
      link: { text: 'الانتقال إلى الاجتماعات', url: '/meetings' },
    },
  ]

  const coordinatorSections: GuideSection[] = [
    {
      id: 'co-1',
      title: 'مؤشرات لوحة التحكم التحليلية (Materialized KPIs)',
      icon: Sparkles,
      summary: 'متابعة مؤشرات الإنجاز، نسب التسكين، السعات الأكاديمية، والفرق المتأخرة.',
      steps: [
        'استعرض إحصائيات الإنجاز والفرق اللحظية المستخرجة من الجداول المادية عالية الأداء.',
        'اطلع على قائمة الفرق المتأخرة في التسليم للتدخل الاستباقي.',
      ],
      link: { text: 'الانتقال إلى لوحة المنسق', url: '/coordinator/dashboard' },
    },
    {
      id: 'co-2',
      title: 'إدارة قوالب المراحل الأكاديمية',
      icon: Layers,
      summary: 'بناء قوالب المراحل، تحديد الأوزان النسبية للدرجات، وتطبيقها على الأقسام.',
      steps: [
        'انتقل إلى "قوالب المراحل والتقييم" وأنشئ قالباً للفصل الأكاديمي الحالي.',
        'أضف المراحل، وحدد تواريخ الاستحقاق ونوع التقييم (رقمي أو اجتياز/رسوب).',
        'تأكد من أن مجموع أوزان المراحل الرقمية يساوي 100%.',
      ],
      link: { text: 'إدارة قوالب المراحل', url: '/coordinator/stage-templates' },
    },
    {
      id: 'co-3',
      title: 'إدارة فك القفل وتسكين الطلاب المعلقين',
      icon: Users,
      summary: 'الموافقة على القفل الناقص، فك القفل الاستثنائي، وتسكين الطلبة غير المنضمين.',
      steps: [
        'راجع طلبات القفل الناقص المرفوعة من المشرفين واعتمدها أو ارفضها.',
        'استخدم خيار "فك القفل الاستثنائي" لأي فريق يحتاج تعديلاً طارئاً مع توثيق السبب.',
        'ادخل على صفحة "الطلاب المعلقون" لتسكين الطلبة الذين لم ينضموا لفرق بعد انتهاء الفترة.',
      ],
      link: { text: 'الطلاب المعلقون', url: '/coordinator/unassigned' },
    },
    {
      id: 'co-4',
      title: 'مركز التصدير المعتمد (Excel و PDF رسمي)',
      icon: FileSpreadsheet,
      summary: 'تصدير كشوف الدرجات الرسمية، القوائم المعتمدة، وتوزيع الطلاب.',
      steps: [
        'افتح "تصدير كشوف الدرجات" لتصفية ومعاينة الدرجات الرقمية فقط للطلاب والفرق.',
        'حمل مصنف Excel متعدد الأوراق (3 أوراق عمل تفصيلية) أو وثيقة PDF رسمية بشعار الجامعة والاعتمادات.',
        'افتح "تصدير القوائم النهائية" لاستخراج كشوف الفرق المقفلة وسعات المشرفين.',
      ],
      link: { text: 'كشوف الدرجات الرسمية', url: '/coordinator/exports/grades' },
    },
  ]

  const adminSections: GuideSection[] = [
    {
      id: 'ad-1',
      title: 'إدارة الهيكل الأكاديمي والفصول الدراسية',
      icon: GraduationCap,
      summary: 'إدارة الكليات، الأقسام، ونوافذ التسجيل وفترات تشكيل الفرق.',
      steps: [
        'إضافة وتعديل الكليات والأقسام وتحديد رموزها الأكاديمية.',
        'إنشاء الفصول الدراسية وتحديد أحجام الفرق (الحد الأدنى والأقصى) وتواريخ إغلاق التشكيل.',
      ],
      link: { text: 'الفصول الدراسية', url: '/admin/academic-terms' },
    },
    {
      id: 'ad-2',
      title: 'ضبط طاقات وسعات المشرفين',
      icon: Award,
      summary: 'تحديد السعة الاستيعابية المعتمدة لكل عضو هيئة تدريس ومتابعة تاريخ التعديلات.',
      steps: [
        'استعرض دليل المشرفين واضبط سعة كل مشرف حسب العبء التدريسي المعتمد.',
        'تتبع سجل التعديلات الموثق في النظام.',
      ],
      link: { text: 'دليل المشرفين', url: '/supervisors' },
    },
    {
      id: 'ad-3',
      title: 'مراقبة سجل التدقيق الإداري (Audit Logs)',
      icon: ShieldCheck,
      summary: 'متابعة كافة العمليات الحساسة في النظام وتصدير السجلات.',
      steps: [
        'مراقبة عمليات تسجيل الدخول، فك القفل الاستثنائي، تعديل السعات، ونقل الفرق.',
        'تصدير سجل التدقيق إلى Excel أو PDF لمراجع الجودة والاعتماد الأكاديمي.',
      ],
    },
  ]

  const getActiveSections = () => {
    let list: GuideSection[] = []
    if (activeTab === 'student') list = studentSections
    if (activeTab === 'supervisor') list = supervisorSections
    if (activeTab === 'coordinator') list = coordinatorSections
    if (activeTab === 'admin') list = adminSections

    if (!searchQuery.trim()) return list
    const q = searchQuery.toLowerCase()
    return list.filter(
      (sec) =>
        sec.title.toLowerCase().includes(q) ||
        sec.summary.toLowerCase().includes(q) ||
        sec.steps.some((st) => st.toLowerCase().includes(q))
    )
  }

  const sections = getActiveSections()

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <AdminNav />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Link to="/dashboard" className="hover:text-blue-700 transition-colors">
            لوحة التحكم
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-semibold">دليل المستخدم والتوثيق الأكاديمي</span>
        </div>

        {/* Header Hero Banner */}
        <div className="bg-gradient-to-r from-[#1e40af] via-[#1e3a8a] to-[#0f172a] rounded-3xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-medium text-blue-100 border border-white/10">
                <BookOpen className="w-3.5 h-3.5 text-blue-300" />
                <span>دليل الاستخدام الرسمي • المرحلة 1.2.6</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                مركز المساعدة ودليل استخدام المنصة
              </h1>
              <p className="text-sm text-blue-100/90 max-w-2xl leading-relaxed">
                دليل تفاعلي متكامل يوضح كافة الإجراءات والخطوات الأكاديمية لكل من الطالب، المشرف،
                المنسق، ومدير النظام وفق لوائح مشاريع التخرج المعتمدة.
              </p>
            </div>

            {/* Quick Link to OpenAPI Docs */}
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold backdrop-blur-md transition-all self-start md:self-auto shrink-0 shadow-xs"
            >
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>دليل API التفاعلي (OpenAPI)</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </a>
          </div>
        </div>

        {/* Search and Tabs Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في دليل الاستخدام والتعليمات..."
                className="w-full text-xs rounded-xl border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-700 focus:ring-1 focus:ring-blue-700 py-2.5 pe-3 ps-9 transition-colors"
              />
            </div>

            {/* Role Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('student')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'student'
                    ? 'bg-white text-blue-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                دليل الطالب
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('supervisor')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'supervisor'
                    ? 'bg-white text-blue-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                دليل المشرف
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('coordinator')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'coordinator'
                    ? 'bg-white text-blue-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                دليل المنسق
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'admin'
                    ? 'bg-white text-blue-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                دليل مدير النظام
              </button>
            </div>
          </div>
        </div>

        {/* Guide Sections Accordion Cards */}
        <div className="space-y-3">
          {sections.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">لا توجد نتائج تطابق بحثك</p>
              <p className="text-xs text-slate-400">جرب كتابة كلمات بحثية أخرى أو اختر تبويباً مختلفاً</p>
            </div>
          ) : (
            sections.map((section) => {
              const isOpen = openSectionId === section.id
              const IconComponent = section.icon

              return (
                <div
                  key={section.id}
                  className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden transition-all duration-200 hover:border-slate-300"
                >
                  <button
                    type="button"
                    onClick={() => setOpenSectionId(isOpen ? null : section.id)}
                    className="w-full text-right p-4 sm:p-5 flex items-start sm:items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1e40af] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-sm sm:text-base font-bold text-slate-900">
                          {section.title}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {section.summary}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md hidden sm:inline-block">
                        {section.steps.length} خطوات
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-blue-700' : ''
                        }`}
                      />
                    </div>
                  </button>

                  {/* Expanded Content */}
                  {isOpen && (
                    <div className="px-5 pb-5 pt-2 border-t border-slate-100 bg-slate-50/40 space-y-4">
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-bold text-slate-700">الخطوات والإجراءات المعتمدة:</h3>
                        <ol className="space-y-2">
                          {section.steps.map((step, idx) => (
                            <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                              <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <span className="leading-relaxed">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>

                      {section.link && (
                        <div className="pt-2">
                          <Link
                            to={section.link.url}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e40af] hover:text-[#1e3a8a] bg-blue-50/80 px-3 py-1.5 rounded-xl border border-blue-200/60 transition-colors"
                          >
                            <span>{section.link.text}</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Footer Support Info */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="font-semibold text-slate-800">تحتاج إلى مساعدة إضافية أو واجهت مشكلة؟</span>
            <p className="mt-0.5">تواصل مع منسق مشاريع التخرج بالقسم الأكاديمي أو الدعم الفني للكلية.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-slate-400 font-mono">الإصدار 1.0.0 (Phase 1.2.6)</span>
          </div>
        </div>
      </main>
    </div>
  )
}
