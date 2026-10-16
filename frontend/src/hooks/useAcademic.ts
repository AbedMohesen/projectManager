import { useQuery } from '@tanstack/react-query'
import { academicService } from '@/services/academicService'

export const FACULTIES_QUERY_KEY = 'faculties'
export const DEPARTMENTS_QUERY_KEY = 'departments'
export const ACADEMIC_TERMS_QUERY_KEY = 'academic-terms'

export function useFaculties(activeOnly = false) {
  return useQuery({
    queryKey: [FACULTIES_QUERY_KEY, { activeOnly }],
    queryFn: () => academicService.getFaculties(activeOnly),
  })
}

export function useDepartments(facultyId?: number, activeOnly = false) {
  return useQuery({
    queryKey: [DEPARTMENTS_QUERY_KEY, { facultyId, activeOnly }],
    queryFn: () => academicService.getDepartments(facultyId, activeOnly),
  })
}

export function useAcademicTerms(activeOnly = false) {
  return useQuery({
    queryKey: [ACADEMIC_TERMS_QUERY_KEY, { activeOnly }],
    queryFn: () => academicService.getAcademicTerms(activeOnly),
  })
}
