import type { Faculty, Department, AcademicTerm } from './academic'
import type { User } from './auth'
import type { Team } from './team'

export type EvaluationType = 'pass_fail' | 'numeric'

export interface StageBlueprintItem {
  name: string
  description?: string
  relative_days?: number
  due_at?: string
  weight?: number | null
  evaluation_type?: EvaluationType
}

export interface StageTemplate {
  id: number
  faculty_id: number
  department_id?: number | null
  academic_term_id: number
  name: string
  evaluation_type: EvaluationType
  is_active: boolean
  stages_data?: StageBlueprintItem[]
  created_at: string
  updated_at: string
  faculty?: Faculty
  department?: Department | null
  academic_term?: AcademicTerm
}

export interface StageDeadlineExtension {
  id: number
  stage_id: number
  old_due_at: string
  new_due_at: string
  extended_by: number
  reason?: string | null
  created_at: string
  extended_by_user?: User
}

export interface Stage {
  id: number
  stage_template_id: number
  team_id: number
  name: string
  description?: string | null
  due_at: string
  weight?: number | string | null
  evaluation_type: EvaluationType
  is_locked: boolean
  locked_at?: string | null
  created_at: string
  updated_at: string
  template?: StageTemplate
  team?: Team
  deadline_extensions?: StageDeadlineExtension[]
  latest_deadline_extension?: StageDeadlineExtension | null
}

export interface CreateStageTemplatePayload {
  faculty_id: number
  department_id?: number | null
  academic_term_id: number
  name: string
  evaluation_type: EvaluationType
  is_active?: boolean
  stages_data?: StageBlueprintItem[]
}

export interface UpdateStageTemplatePayload {
  name?: string
  evaluation_type?: EvaluationType
  is_active?: boolean
  stages_data?: StageBlueprintItem[]
  department_id?: number | null
  faculty_id?: number
  academic_term_id?: number
}

export interface UpdateStagePayload {
  name?: string
  description?: string | null
  due_at?: string
  weight?: number | null
  evaluation_type?: EvaluationType
}

export interface ExtendDeadlinePayload {
  new_due_at: string
  reason?: string | null
}
