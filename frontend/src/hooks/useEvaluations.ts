import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { evaluationService } from '@/services/evaluationService'
import type { SaveEvaluationPayload } from '@/types/evaluation'

export const EVALUATION_KEYS = {
  stageEvaluation: (stageId: number) => ['stages', stageId, 'evaluation'] as const,
  teamEvaluations: (teamId: number) => ['teams', teamId, 'evaluations'] as const,
}

export function useStageEvaluation(stageId: number) {
  return useQuery({
    queryKey: EVALUATION_KEYS.stageEvaluation(stageId),
    queryFn: () => evaluationService.getStageEvaluation(stageId),
    enabled: Boolean(stageId),
  })
}

export function useTeamEvaluations(teamId: number) {
  return useQuery({
    queryKey: EVALUATION_KEYS.teamEvaluations(teamId),
    queryFn: () => evaluationService.getTeamEvaluations(teamId),
    enabled: Boolean(teamId),
  })
}

export function useSaveEvaluationMutation(stageId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SaveEvaluationPayload) =>
      evaluationService.saveStageEvaluation(stageId, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(EVALUATION_KEYS.stageEvaluation(stageId), data)
      if (data.team_id) {
        queryClient.invalidateQueries({ queryKey: EVALUATION_KEYS.teamEvaluations(data.team_id) })
      }
    },
  })
}

export function useApproveEvaluationMutation(stageId?: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (evaluationId: number) => evaluationService.approveEvaluation(evaluationId),
    onSuccess: (data) => {
      if (stageId) {
        queryClient.setQueryData(EVALUATION_KEYS.stageEvaluation(stageId), data)
      } else if (data.stage_id) {
        queryClient.setQueryData(EVALUATION_KEYS.stageEvaluation(data.stage_id), data)
      }
      if (data.team_id) {
        queryClient.invalidateQueries({ queryKey: EVALUATION_KEYS.teamEvaluations(data.team_id) })
      }
    },
  })
}
