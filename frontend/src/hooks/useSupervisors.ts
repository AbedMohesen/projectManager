import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supervisorService } from '@/services/supervisorService'
import type {
  SupervisorFilters,
  UpdateCapacityPayload,
  UpdateSupervisorProfilePayload,
} from '@/types/supervisor'

export const SUPERVISORS_QUERY_KEY = 'supervisors'
export const SUPERVISOR_QUERY_KEY = 'supervisor'
export const TAGS_QUERY_KEY = 'tags'
export const CAPACITY_HISTORY_QUERY_KEY = 'capacity-history'

/**
 * Hook to fetch paginated supervisor profiles with filters.
 */
export function useSupervisors(filters?: SupervisorFilters) {
  return useQuery({
    queryKey: [SUPERVISORS_QUERY_KEY, filters],
    queryFn: () => supervisorService.getSupervisors(filters),
  })
}

/**
 * Hook to fetch a single supervisor profile by ID.
 */
export function useSupervisor(id: number) {
  return useQuery({
    queryKey: [SUPERVISOR_QUERY_KEY, id],
    queryFn: () => supervisorService.getSupervisor(id),
    enabled: Boolean(id),
  })
}

/**
 * Hook to fetch capacity history for a supervisor profile.
 */
export function useSupervisorCapacityHistory(id: number) {
  return useQuery({
    queryKey: [CAPACITY_HISTORY_QUERY_KEY, id],
    queryFn: () => supervisorService.getCapacityHistory(id),
    enabled: Boolean(id),
  })
}

/**
 * Hook to fetch all available domain tags.
 */
export function useAllTags(search?: string) {
  return useQuery({
    queryKey: [TAGS_QUERY_KEY, search],
    queryFn: () => supervisorService.getAllTags(search),
  })
}

/**
 * Mutation to update supervisor profile.
 */
export function useUpdateSupervisorProfile(supervisorId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: UpdateSupervisorProfilePayload) =>
      supervisorService.updateSupervisorProfile(supervisorId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SUPERVISORS_QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: [SUPERVISOR_QUERY_KEY, supervisorId] })
    },
  })
}

/**
 * Mutation to update supervisor capacity.
 */
export function useUpdateSupervisorCapacity(supervisorId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: UpdateCapacityPayload) =>
      supervisorService.updateCapacity(supervisorId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SUPERVISORS_QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: [SUPERVISOR_QUERY_KEY, supervisorId] })
      queryClient.invalidateQueries({ queryKey: [CAPACITY_HISTORY_QUERY_KEY, supervisorId] })
    },
  })
}

/**
 * Mutation to add a tag to a supervisor profile.
 */
export function useAddSupervisorTag(supervisorId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: { name?: string; tag_id?: number }) =>
      supervisorService.addSupervisorTag(supervisorId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SUPERVISOR_QUERY_KEY, supervisorId] })
      queryClient.invalidateQueries({ queryKey: [SUPERVISORS_QUERY_KEY] })
      queryClient.invalidateQueries({ queryKey: [TAGS_QUERY_KEY] })
    },
  })
}

/**
 * Mutation to remove a tag from a supervisor profile.
 */
export function useRemoveSupervisorTag(supervisorId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (tagId: number) => supervisorService.removeSupervisorTag(supervisorId, tagId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [SUPERVISOR_QUERY_KEY, supervisorId] })
      queryClient.invalidateQueries({ queryKey: [SUPERVISORS_QUERY_KEY] })
    },
  })
}
