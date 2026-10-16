import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { stageService } from '@/services/stageService'
import type {
  CreateStageTemplatePayload,
  UpdateStageTemplatePayload,
  UpdateStagePayload,
  ExtendDeadlinePayload,
} from '@/types/stage'

export const STAGE_KEYS = {
  templates: (filters?: Record<string, any>) => ['stage-templates', filters] as const,
  template: (id: number) => ['stage-templates', id] as const,
  teamStages: (teamId: number) => ['teams', teamId, 'stages'] as const,
  stage: (id: number) => ['stages', id] as const,
  extensions: (stageId: number) => ['stages', stageId, 'extensions'] as const,
}

export function useStageTemplates(filters?: {
  faculty_id?: number
  department_id?: number
  academic_term_id?: number
  is_active?: boolean
  search?: string
}) {
  return useQuery({
    queryKey: STAGE_KEYS.templates(filters),
    queryFn: () => stageService.getTemplates(filters),
  })
}

export function useStageTemplate(id: number) {
  return useQuery({
    queryKey: STAGE_KEYS.template(id),
    queryFn: () => stageService.getTemplate(id),
    enabled: Boolean(id),
  })
}

export function useTeamStages(teamId: number) {
  return useQuery({
    queryKey: STAGE_KEYS.teamStages(teamId),
    queryFn: () => stageService.getTeamStages(teamId),
    enabled: Boolean(teamId),
  })
}

export function useStage(id: number) {
  return useQuery({
    queryKey: STAGE_KEYS.stage(id),
    queryFn: () => stageService.getStage(id),
    enabled: Boolean(id),
  })
}

export function useStageExtensions(stageId: number) {
  return useQuery({
    queryKey: STAGE_KEYS.extensions(stageId),
    queryFn: () => stageService.getExtensions(stageId),
    enabled: Boolean(stageId),
  })
}

export function useCreateStageTemplateMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateStageTemplatePayload) => stageService.createTemplate(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stage-templates'] })
    },
  })
}

export function useUpdateStageTemplateMutation(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateStageTemplatePayload) => stageService.updateTemplate(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stage-templates'] })
      queryClient.invalidateQueries({ queryKey: STAGE_KEYS.template(id) })
    },
  })
}

export function useDeleteStageTemplateMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => stageService.deleteTemplate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stage-templates'] })
    },
  })
}

export function useApplyTemplateMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ templateId, teamId }: { templateId: number; teamId: number }) =>
      stageService.applyTemplateToTeam(templateId, teamId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: STAGE_KEYS.teamStages(variables.teamId) })
    },
  })
}

export function useUpdateStageMutation(teamId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ stageId, payload }: { stageId: number; payload: UpdateStagePayload }) =>
      stageService.updateStage(stageId, payload),
    onSuccess: (data) => {
      if (teamId) {
        queryClient.invalidateQueries({ queryKey: STAGE_KEYS.teamStages(teamId) })
      }
      queryClient.invalidateQueries({ queryKey: STAGE_KEYS.stage(data.data.id) })
    },
  })
}

export function useLockStageMutation(teamId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (stageId: number) => stageService.lockStage(stageId),
    onSuccess: (data) => {
      if (teamId) {
        queryClient.invalidateQueries({ queryKey: STAGE_KEYS.teamStages(teamId) })
      }
      queryClient.invalidateQueries({ queryKey: STAGE_KEYS.stage(data.data.id) })
    },
  })
}

export function useExtendDeadlineMutation(teamId?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ stageId, payload }: { stageId: number; payload: ExtendDeadlinePayload }) =>
      stageService.extendDeadline(stageId, payload),
    onSuccess: (_, variables) => {
      if (teamId) {
        queryClient.invalidateQueries({ queryKey: STAGE_KEYS.teamStages(teamId) })
      }
      queryClient.invalidateQueries({ queryKey: STAGE_KEYS.stage(variables.stageId) })
      queryClient.invalidateQueries({ queryKey: STAGE_KEYS.extensions(variables.stageId) })
    },
  })
}
