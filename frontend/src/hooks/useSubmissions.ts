import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { submissionService } from '@/services/submissionService'
import type { SubmitPayload } from '@/types/submission'

export const SUBMISSION_QUERY_KEY = 'submission'
export const SUBMISSION_VERSIONS_QUERY_KEY = 'submission-versions'

export function useStageSubmission(stageId: number) {
  return useQuery({
    queryKey: [SUBMISSION_QUERY_KEY, stageId],
    queryFn: () => submissionService.getStageSubmission(stageId),
    enabled: Boolean(stageId),
  })
}

export function useSubmissionVersions(submissionId?: number, withTrashed = false) {
  return useQuery({
    queryKey: [SUBMISSION_VERSIONS_QUERY_KEY, submissionId, { withTrashed }],
    queryFn: () => (submissionId ? submissionService.getSubmissionVersions(submissionId, withTrashed) : []),
    enabled: Boolean(submissionId),
  })
}

export function useSubmitDeliverableMutation(stageId: number) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (payload: SubmitPayload) => submissionService.submitDeliverable(stageId, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [SUBMISSION_QUERY_KEY, stageId] })
      if (data?.id) {
        queryClient.invalidateQueries({ queryKey: [SUBMISSION_VERSIONS_QUERY_KEY, data.id] })
      }
    },
  })
}
