import { useState, useMemo } from 'react'
import {
  Award,
  GraduationCap,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react'
import { SupervisorCard } from '@/components/supervisors/SupervisorCard'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Tag } from '@/components/ui/Tag'
import { useAllTags, useSupervisors } from '@/hooks/useSupervisors'
import { useQuery } from '@tanstack/react-query'
import { academicService } from '@/services/academicService'

export default function SupervisorsListPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTagId, setSelectedTagId] = useState<number | undefined>(undefined)
  const [facultyId, setFacultyId] = useState<number | undefined>(undefined)
  const [departmentId, setDepartmentId] = useState<number | undefined>(undefined)
  const [onlyAccepting, setOnlyAccepting] = useState<boolean>(false)

  // Fetch all tags for the filter bar
  const { data: tags = [] } = useAllTags()

  // Fetch faculties
  const { data: faculties = [] } = useQuery({
    queryKey: ['faculties'],
    queryFn: () => academicService.getFaculties(true),
  })

  // Fetch all departments
  const { data: allDepartments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: () => academicService.getDepartments(undefined, true),
  })

  // Filter available departments based on selected faculty
  const availableDepartments = useMemo(() => {
    if (!facultyId) return allDepartments
    return allDepartments.filter((d) => d.faculty_id === facultyId)
  }, [allDepartments, facultyId])

  // Handle faculty change with cascading department reset
  const handleFacultyChange = (newFacultyId?: number) => {
    setFacultyId(newFacultyId)
    if (newFacultyId && departmentId) {
      const match = allDepartments.find((d) => d.id === departmentId && d.faculty_id === newFacultyId)
      if (!match) {
        setDepartmentId(undefined)
      }
    }
  }

  // Build filter params for API
  const filterParams = useMemo(() => {
    return {
      search: searchTerm.trim() || undefined,
      faculty_id: facultyId,
      department_id: departmentId,
      tag_id: selectedTagId,
      is_accepting_registrations: onlyAccepting ? true : undefined,
    }
  }, [searchTerm, facultyId, departmentId, selectedTagId, onlyAccepting])

  // Fetch supervisor profiles
  const { data: supervisorsData, isLoading } = useSupervisors(filterParams)
  const supervisors = supervisorsData?.data ?? []

  const handleResetFilters = () => {
    setSearchTerm('')
    setFacultyId(undefined)
    setDepartmentId(undefined)
    setSelectedTagId(undefined)
    setOnlyAccepting(false)
  }

  const hasActiveFilters = Boolean(
    searchTerm || facultyId || departmentId || selectedTagId || onlyAccepting
  )

  return (
    <div className="min-h-screen bg-slate-50/50 pb-16">
      {/* ─── Hero Academic Banner ────────────────────────────────────────────── */}
      <div className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white py-12 px-4 sm:px-6 lg:px-8 border-b border-blue-950">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-700/60 text-blue-100 text-xs font-semibold mb-3 border border-blue-500/30">
                <GraduationCap className="w-4 h-4 text-teal-300" />
                <span>منصة مشاريع التخرج الأكاديمية</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                دليل المشرفين الأكاديميين ومجالات الإشراف
              </h1>
              <p className="mt-2 text-base text-blue-100/90 max-w-2xl leading-relaxed">
                استعرض أعضاء الهيئة التدريسية، مجالات أبحاثهم، والطاقة الاستيعابية المتاحة لتسجيل وإشراف مشاريع التخرج الجامعية.
              </p>
            </div>

            {/* Quick Stats Pill */}
            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/15 shrink-0">
              <div className="text-center px-2">
                <div className="text-2xl font-black text-white">{supervisors.length}</div>
                <div className="text-xs text-blue-200">مشرف معتمد</div>
              </div>
              <div className="w-px h-8 bg-white/20" />
              <div className="text-center px-2">
                <div className="text-2xl font-black text-teal-300">{tags.length}</div>
                <div className="text-xs text-blue-200">مجال بحثي</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        {/* ─── Filter & Search Box (Faculty then Department) ──────────────────── */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 mb-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-center">
            {/* Search Input (4 cols) */}
            <div className="lg:col-span-4 relative">
              <div className="absolute inset-y-0 start-0 ps-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-5 h-5" />
              </div>
              <Input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث بالاسم، الكلمات المفتاحية، أو الوسوم..."
                className="ps-10 h-11 bg-slate-50/50 border-slate-200 focus:bg-white"
              />
            </div>

            {/* 1. Faculty Dropdown (3 cols) */}
            <div className="lg:col-span-3">
              <select
                value={facultyId || ''}
                onChange={(e) =>
                  handleFacultyChange(e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full h-11 px-3.5 bg-slate-50/50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:bg-white"
              >
                <option value="">جميع الكليات الجامعية</option>
                {faculties.map((fac) => (
                  <option key={fac.id} value={fac.id}>
                    {fac.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Department Dropdown — Cascaded from Faculty (3 cols) */}
            <div className="lg:col-span-3">
              <select
                value={departmentId || ''}
                onChange={(e) =>
                  setDepartmentId(e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full h-11 px-3.5 bg-slate-50/50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-800 focus:bg-white"
              >
                <option value="">
                  {facultyId ? 'جميع أقسام الكلية المختارة' : 'جميع الأقسام الأكاديمية'}
                </option>
                {availableDepartments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Registration Acceptance Filter + Reset (2 cols) */}
            <div className="lg:col-span-2 flex items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyAccepting}
                  onChange={(e) => setOnlyAccepting(e.target.checked)}
                  className="w-4 h-4 text-blue-800 rounded border-slate-300 focus:ring-blue-700"
                />
                <span>متاح فقط</span>
              </label>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="text-slate-500 hover:text-slate-800 text-xs px-2"
                >
                  <RotateCcw className="w-3.5 h-3.5 me-1" />
                  إعادة ضبط
                </Button>
              )}
            </div>
          </div>

          {/* ─── Tags Filter Carousel / Bar ──────────────────────────────────── */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-2 text-xs font-semibold text-slate-500">
              <Award className="w-3.5 h-3.5 text-teal-600" />
              <span>تصفية سريعة حسب المجالات البحثية:</span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag
                variant="neutral"
                size="sm"
                selected={selectedTagId === undefined}
                onClick={() => setSelectedTagId(undefined)}
                className="cursor-pointer font-medium"
              >
                جميع المجالات ({tags.length})
              </Tag>
              {tags.map((tag) => (
                <Tag
                  key={tag.id}
                  variant="teal"
                  size="sm"
                  selected={selectedTagId === tag.id}
                  onClick={() => setSelectedTagId(selectedTagId === tag.id ? undefined : tag.id)}
                  className="cursor-pointer"
                >
                  {tag.name}
                  {tag.supervisor_profiles_count !== undefined && (
                    <span className="ms-1 opacity-70 text-[10px]">({tag.supervisor_profiles_count})</span>
                  )}
                </Tag>
              ))}
            </div>
          </div>
        </div>

        {/* ─── Supervisors Grid / List ─────────────────────────────────────────── */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-slate-200 rounded-xl" />
                  <div className="space-y-2 flex-1">
                    <div className="w-2/3 h-4 bg-slate-200 rounded" />
                    <div className="w-1/3 h-3 bg-slate-200 rounded" />
                  </div>
                </div>
                <div className="w-full h-8 bg-slate-100 rounded-lg" />
                <div className="flex gap-2">
                  <div className="w-16 h-5 bg-slate-200 rounded-full" />
                  <div className="w-20 h-5 bg-slate-200 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : supervisors.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {supervisors.map((profile) => (
              <SupervisorCard
                key={profile.id}
                profile={profile}
                selectedTagId={selectedTagId}
                onTagClick={(tagId) => setSelectedTagId(selectedTagId === tagId ? undefined : tagId)}
              />
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center max-w-lg mx-auto">
            <div className="w-16 h-16 bg-blue-50 text-blue-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-1">لم يتم العثور على أي مشرفين</h3>
            <p className="text-sm text-slate-500 mb-6">
              لا توجد نتائج تطابق معايير البحث والفلترة المحددة. جرب تغيير خيارات البحث أو إعادة الضبط.
            </p>
            <Button variant="outline" onClick={handleResetFilters}>
              <RotateCcw className="w-4 h-4 me-1.5" />
              إعادة تعيين خيارات التصفية
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
