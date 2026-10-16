<?php

namespace App\Services;

use App\Enums\EvaluationType;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Exceptions\TeamLockedException;
use App\Models\Stage;
use App\Models\StageDeadlineExtension;
use App\Models\StageTemplate;
use App\Models\Team;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class StageService
{
    /**
     * Get stage templates with optional filters.
     */
    public function getTemplates(array $filters = []): Collection
    {
        $query = StageTemplate::with(['faculty', 'department', 'academicTerm'])
            ->orderByDesc('created_at');

        if (! empty($filters['faculty_id'])) {
            $query->where('faculty_id', $filters['faculty_id']);
        }

        if (! empty($filters['department_id'])) {
            $query->where('department_id', $filters['department_id']);
        }

        if (! empty($filters['academic_term_id'])) {
            $query->where('academic_term_id', $filters['academic_term_id']);
        }

        if (isset($filters['is_active'])) {
            $query->where('is_active', filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN));
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where('name', 'like', "%{$search}%");
        }

        return $query->get();
    }

    /**
     * Coordinator creates a stage template (FR-18).
     */
    public function createTemplate(User $coordinator, array $data): StageTemplate
    {
        return DB::transaction(function () use ($coordinator, $data) {
            $template = StageTemplate::create([
                'faculty_id'       => $data['faculty_id'],
                'department_id'    => $data['department_id'] ?? null,
                'academic_term_id' => $data['academic_term_id'],
                'name'             => $data['name'],
                'evaluation_type'  => $data['evaluation_type'] ?? EvaluationType::PassFail->value,
                'is_active'        => $data['is_active'] ?? true,
                'stages_data'      => $data['stages_data'] ?? [],
            ]);

            AuditLogService::log(
                actorId: $coordinator->id,
                action: 'stage_templates.create',
                entityType: 'stage_template',
                entityId: $template->id,
                oldValue: null,
                newValue: $template->toArray()
            );

            return $template->load(['faculty', 'department', 'academicTerm']);
        });
    }

    /**
     * Coordinator updates a stage template.
     */
    public function updateTemplate(User $coordinator, int $templateId, array $data): StageTemplate
    {
        return DB::transaction(function () use ($coordinator, $templateId, $data) {
            $template = StageTemplate::where('id', $templateId)->lockForUpdate()->firstOrFail();
            $oldValues = $template->toArray();

            $template->update(array_filter([
                'name'             => $data['name'] ?? $template->name,
                'evaluation_type'  => $data['evaluation_type'] ?? $template->evaluation_type,
                'is_active'        => isset($data['is_active']) ? $data['is_active'] : $template->is_active,
                'stages_data'      => $data['stages_data'] ?? $template->stages_data,
                'department_id'    => array_key_exists('department_id', $data) ? $data['department_id'] : $template->department_id,
                'faculty_id'       => $data['faculty_id'] ?? $template->faculty_id,
                'academic_term_id' => $data['academic_term_id'] ?? $template->academic_term_id,
            ], fn ($val) => $val !== null));

            AuditLogService::log(
                actorId: $coordinator->id,
                action: 'stage_templates.update',
                entityType: 'stage_template',
                entityId: $template->id,
                oldValue: $oldValues,
                newValue: $template->fresh()->toArray()
            );

            return $template->fresh(['faculty', 'department', 'academicTerm']);
        });
    }

    /**
     * Coordinator deletes a stage template if not in use.
     */
    public function deleteTemplate(User $coordinator, int $templateId): bool
    {
        return DB::transaction(function () use ($coordinator, $templateId) {
            $template = StageTemplate::where('id', $templateId)->lockForUpdate()->firstOrFail();

            if ($template->stages()->exists()) {
                throw new InvalidArgumentException('لا يمكن حذف القالب لوجود مراحل تشغيلية مرتبطة بفرق مشاريع.');
            }

            $oldValues = $template->toArray();
            $template->delete();

            AuditLogService::log(
                actorId: $coordinator->id,
                action: 'stage_templates.delete',
                entityType: 'stage_template',
                entityId: $templateId,
                oldValue: $oldValues,
                newValue: null
            );

            return true;
        });
    }

    /**
     * Apply a stage template to a specific team (generate operational stages).
     */
    public function applyTemplateToTeam(int $templateId, int $teamId): array
    {
        return DB::transaction(function () use ($templateId, $teamId) {
            $template = StageTemplate::where('id', $templateId)->firstOrFail();
            $team = Team::where('id', $teamId)->lockForUpdate()->firstOrFail();

            // Default blueprint stages
            $blueprintStages = $template->stages_data ?? [];
            if (empty($blueprintStages)) {
                // If template has no JSON stages_data, create standard initial stage
                $blueprintStages = [
                    [
                        'name'            => 'المرحلة الأولى: وثيقة متطلبات المشروع والتصميم',
                        'description'     => 'تسليم المخططات المعمارية ووثيقة مواصفات المتطلبات.',
                        'relative_days'   => 30,
                        'weight'          => $template->evaluation_type === EvaluationType::Numeric ? 30.0 : null,
                        'evaluation_type' => $template->evaluation_type->value ?? 'pass_fail',
                    ],
                    [
                        'name'            => 'المرحلة الثانية: النموذج الأولي والتنفيذ النصفي',
                        'description'     => 'تسليم النسخة التجريبية الأولى والواجهات البرمجية.',
                        'relative_days'   => 60,
                        'weight'          => $template->evaluation_type === EvaluationType::Numeric ? 35.0 : null,
                        'evaluation_type' => $template->evaluation_type->value ?? 'pass_fail',
                    ],
                    [
                        'name'            => 'المرحلة النهائية: التسليم الختامي والمناقشة',
                        'description'     => 'تسليم التقرير النهائي، الكود المصدري، وعرض المشروع.',
                        'relative_days'   => 90,
                        'weight'          => $template->evaluation_type === EvaluationType::Numeric ? 35.0 : null,
                        'evaluation_type' => $template->evaluation_type->value ?? 'pass_fail',
                    ],
                ];
            }

            $createdStages = [];
            $baseDate = Carbon::now();

            foreach ($blueprintStages as $blueprint) {
                $relativeDays = $blueprint['relative_days'] ?? 30;
                $dueAt = isset($blueprint['due_at']) ? Carbon::parse($blueprint['due_at']) : (clone $baseDate)->addDays($relativeDays);

                $stage = Stage::create([
                    'stage_template_id' => $template->id,
                    'team_id'           => $team->id,
                    'name'              => $blueprint['name'],
                    'description'       => $blueprint['description'] ?? null,
                    'due_at'            => $dueAt,
                    'weight'            => $blueprint['weight'] ?? null,
                    'evaluation_type'   => $blueprint['evaluation_type'] ?? $template->evaluation_type->value,
                    'is_locked'         => false,
                ]);

                $createdStages[] = $stage;
            }

            return $createdStages;
        });
    }

    /**
     * Get operational stages for a team.
     */
    public function getTeamStages(int $teamId): Collection
    {
        return Stage::with(['template', 'deadlineExtensions.extendedByUser'])
            ->where('team_id', $teamId)
            ->orderBy('due_at')
            ->get();
    }

    /**
     * Supervisor or Coordinator updates an operational stage (FR-18, FR-18أ, FR-18ب, US-055, US-093).
     * Enforces FR-18ب: Supervisor cannot modify stage if team is locked without coordinator approval.
     */
    public function updateStage(User $user, int $stageId, array $data): Stage
    {
        return DB::transaction(function () use ($user, $stageId, $data) {
            $stage = Stage::with('team')->where('id', $stageId)->lockForUpdate()->firstOrFail();
            $team = $stage->team;

            $isCoordinator = $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
            $isSupervisor = $user->hasRole(UserRoleScope::Supervisor);

            // Verify supervisor belongs to this team
            if ($isSupervisor && ! $isCoordinator) {
                if ($team->supervisor_id !== $user->supervisorProfile?->id) {
                    throw new InvalidArgumentException('لا يمكنك تعديل مراحل فريق لا تشرف عليه.');
                }

                // FR-18ب (US-093): لا يمكن للمشرف تعديل القالب بعد قفل الفريق إلا بموافقة المنسق
                if ($team->status === TeamStatus::Locked->value) {
                    throw new TeamLockedException('لا يمكن للمشرف تعديل مراحل الفريق بعد قفله إلا بموافقة المنسق وفق FR-18ب.');
                }
            }

            if (isset($data['weight'])) {
                $weight = (float) $data['weight'];
                if ($weight < 0 || $weight > 100) {
                    throw new InvalidArgumentException('يجب أن يكون وزن المرحلة بين 0 و 100.');
                }
            }

            $oldValues = $stage->toArray();

            $stage->update(array_filter([
                'name'            => $data['name'] ?? $stage->name,
                'description'     => array_key_exists('description', $data) ? $data['description'] : $stage->description,
                'due_at'          => isset($data['due_at']) ? Carbon::parse($data['due_at']) : $stage->due_at,
                'weight'          => array_key_exists('weight', $data) ? $data['weight'] : $stage->weight,
                'evaluation_type' => $data['evaluation_type'] ?? $stage->evaluation_type,
            ], fn ($v) => $v !== null));

            // FR-18أ (US-093): كل تعديل من المشرف يُسجَّل في سجل التدقيق
            AuditLogService::log(
                actorId: $user->id,
                action: 'stages.update',
                entityType: 'stage',
                entityId: $stage->id,
                oldValue: $oldValues,
                newValue: $stage->fresh()->toArray()
            );

            return $stage->fresh(['template', 'deadlineExtensions']);
        });
    }

    /**
     * Coordinator officially extends the deadline of a stage (FR-20أ, US-056).
     * Enforces new_due_at > old_due_at, creates audit record in stage_deadline_extensions.
     */
    public function extendDeadline(User $coordinator, int $stageId, string $newDueAt, ?string $reason = null): StageDeadlineExtension
    {
        return DB::transaction(function () use ($coordinator, $stageId, $newDueAt, $reason) {
            $stage = Stage::where('id', $stageId)->lockForUpdate()->firstOrFail();

            $oldDueAt = $stage->due_at;
            $newDueCarbon = Carbon::parse($newDueAt);

            if ($newDueCarbon->lessThanOrEqualTo($oldDueAt)) {
                throw new InvalidArgumentException('الموعد الجديد للتمديد يجب أن يكون لاحقاً للموعد الحالي وفق لائحة FR-20أ.');
            }

            $extension = StageDeadlineExtension::create([
                'stage_id'    => $stage->id,
                'old_due_at'  => $oldDueAt,
                'new_due_at'  => $newDueCarbon,
                'extended_by' => $coordinator->id,
                'reason'      => $reason,
                'created_at'  => now(),
            ]);

            $stage->update([
                'due_at' => $newDueCarbon,
            ]);

            AuditLogService::log(
                actorId: $coordinator->id,
                action: 'stages.extend_deadline',
                entityType: 'stage',
                entityId: $stage->id,
                oldValue: ['due_at' => $oldDueAt->toISOString()],
                newValue: ['due_at' => $newDueCarbon->toISOString(), 'reason' => $reason, 'extension_id' => $extension->id]
            );

            return $extension->load('extendedByUser');
        });
    }

    /**
     * Coordinator or Supervisor locks a stage when finished.
     */
    public function lockStage(User $user, int $stageId): Stage
    {
        return DB::transaction(function () use ($user, $stageId) {
            $stage = Stage::with('team')->where('id', $stageId)->lockForUpdate()->firstOrFail();

            $stage->update([
                'is_locked' => true,
                'locked_at' => now(),
            ]);

            AuditLogService::log(
                actorId: $user->id,
                action: 'stages.lock',
                entityType: 'stage',
                entityId: $stage->id,
                oldValue: ['is_locked' => false],
                newValue: ['is_locked' => true, 'locked_at' => now()]
            );

            return $stage;
        });
    }
}
