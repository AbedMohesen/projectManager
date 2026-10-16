import type { Stage } from './stage'
import type { Team } from './team'
import type { User } from './auth'

export type EvaluationStatus = 'draft' | 'approved' | 'revised'

export interface Evaluation {
  id: number
  stage_id: number
  team_id: number
  evaluator_id: number
  status: EvaluationStatus
  score_numeric: number | string | null
  pass_fail: boolean | null
  comments: string | null
  approved_at: string | null
  created_at: string
  updated_at: string
  stage?: Stage
  team?: Team
  evaluator?: {
    id: number
    user_id: number
    user?: User
  }
}

export interface SaveEvaluationPayload {
  score_numeric?: number | null
  pass_fail?: boolean | null
  comments?: string | null
  status?: EvaluationStatus
}
