<?php

namespace App\Services;

use App\Enums\EvaluationStatus;
use App\Enums\EvaluationType;
use App\Enums\UserRoleScope;
use App\Models\Evaluation;
use App\Models\Stage;
use App\Models\Team;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

class EvaluationService
{
    /**
     * Create or update stage evaluation by the supervisor (FR-24, FR-25, FR-25a, FR-26).
     *
     * @param  array{status?: string, score_numeric?: float|int|null, pass_fail?: bool|null, comments?: string|null}  $data
     */
    public function evaluate(User $user, int $stageId, array $data): Evaluation
    {
        // 1. Separation of Duties enforcement (FR-24, US-073, US-075, US-098)
        $this->ensureSupervisorCanEvaluate($user);

        $stage = Stage::with('team')->findOrFail($stageId);

        if (!$stage->team) {
            throw new NotFoundHttpException('لا يوجد فريق مرتبط بهذه المرحلة.');
        }

        if ($stage->team->supervisor_id !== $user->supervisorProfile?->id) {
            throw new AccessDeniedHttpException('فقط المشرف الأكاديمي المخصص لهذا الفريق يملك صلاحية التقييم (FR-24).');
        }

        // 2. Validate score vs evaluation_type (FR-25, US-078, US-079, US-098)
        $evalType = $stage->evaluation_type instanceof EvaluationType 
            ? $stage->evaluation_type->value 
            : (string) $stage->evaluation_type;

        $scoreNumeric = array_key_exists('score_numeric', $data) ? $data['score_numeric'] : null;
        $passFail     = array_key_exists('pass_fail', $data) ? $data['pass_fail'] : null;
        $comments     = array_key_exists('comments', $data) ? $data['comments'] : null;
        $rawStatus    = $data['status'] ?? EvaluationStatus::Approved->value;

        if ($rawStatus instanceof EvaluationStatus) {
            $status = $rawStatus;
        } else {
            $status = EvaluationStatus::tryFrom($rawStatus) ?? EvaluationStatus::Approved;
        }

        if ($evalType === EvaluationType::PassFail->value) {
            if ($scoreNumeric !== null && $scoreNumeric !== '') {
                throw ValidationException::withMessages([
                    'score_numeric' => ['المرحلة تتبع نظام Pass/Fail، لا يمكن إدخال درجة رقمية (FR-25).'],
                ]);
            }

            if ($passFail === null && $status === EvaluationStatus::Approved) {
                throw ValidationException::withMessages([
                    'pass_fail' => ['يجب تحديد نتيجة الاجتياز (Pass أو Fail) للمرحلة (FR-25).'],
                ]);
            }

            // Ensure numeric is strictly null
            $scoreNumeric = null;
            if ($passFail !== null) {
                $passFail = filter_var($passFail, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? (bool) $passFail;
            }
        } elseif ($evalType === EvaluationType::Numeric->value) {
            if ($passFail !== null) {
                throw ValidationException::withMessages([
                    'pass_fail' => ['المرحلة تتبع نظام التقييم الرقمي، لا يمكن إدخال نتيجة Pass/Fail (FR-25).'],
                ]);
            }

            if ($scoreNumeric === null && $status === EvaluationStatus::Approved) {
                throw ValidationException::withMessages([
                    'score_numeric' => ['يجب إدخال الدرجة الرقمية للمرحلة (FR-25).'],
                ]);
            }

            if ($scoreNumeric !== null) {
                if (!is_numeric($scoreNumeric) || $scoreNumeric < 0 || $scoreNumeric > 100) {
                    throw ValidationException::withMessages([
                        'score_numeric' => ['درجة التقييم يجب أن تكون بين 0 و 100 حصراً (FR-25).'],
                    ]);
                }
                $scoreNumeric = round((float) $scoreNumeric, 2);
            }
        }

        // 3. Find existing or instantiate new
        $existing = Evaluation::where('stage_id', $stage->id)
            ->where('team_id', $stage->team_id)
            ->first();

        $isNew = !$existing;
        $oldValues = $existing ? $existing->toArray() : null;

        $approvedAt = null;
        if ($status === EvaluationStatus::Approved) {
            $approvedAt = now();
        } elseif ($existing && $existing->status === EvaluationStatus::Approved && $status === EvaluationStatus::Revised) {
            $approvedAt = now();
        }

        $evaluation = Evaluation::updateOrCreate(
            [
                'stage_id' => $stage->id,
                'team_id'  => $stage->team_id,
            ],
            [
                'evaluator_id'  => $user->supervisorProfile->id,
                'status'        => $status->value,
                'score_numeric' => $scoreNumeric,
                'pass_fail'     => $passFail,
                'comments'      => $comments,
                'approved_at'   => $approvedAt ?? ($existing?->approved_at),
            ]
        );

        // 4. Audit Log
        AuditLogService::log(
            $user->id,
            $isNew ? 'evaluation.created' : ($status === EvaluationStatus::Approved ? 'evaluation.approved' : 'evaluation.updated'),
            'evaluation',
            $evaluation->id,
            $oldValues,
            $evaluation->fresh()->toArray()
        );

        return $evaluation->load(['stage', 'team', 'evaluator.user']);
    }

    /**
     * Approve a draft evaluation (FR-26).
     */
    public function approveEvaluation(User $user, int $evaluationId): Evaluation
    {
        $this->ensureSupervisorCanEvaluate($user);

        $evaluation = Evaluation::with(['stage.team'])->findOrFail($evaluationId);

        if ($evaluation->team->supervisor_id !== $user->supervisorProfile?->id) {
            throw new AccessDeniedHttpException('فقط المشرف الأكاديمي المخصص لهذا الفريق يملك صلاحية اعتماد التقييم (FR-24).');
        }

        $oldValues = $evaluation->toArray();

        $evaluation->update([
            'status'      => EvaluationStatus::Approved->value,
            'approved_at' => now(),
        ]);

        AuditLogService::log(
            $user->id,
            'evaluation.approved',
            'evaluation',
            $evaluation->id,
            $oldValues,
            $evaluation->fresh()->toArray()
        );

        $evaluation->loadMissing(['team.activeMembers', 'stage']);
        if ($evaluation->team && $evaluation->team->activeMembers) {
            foreach ($evaluation->team->activeMembers as $member) {
                app(\App\Services\NotificationService::class)->send(
                    $member->student_id,
                    'notifications.evaluation_approved',
                    [
                        'stage_title' => $evaluation->stage->title,
                        'team_name'   => $evaluation->team->name ?? ('فريق #' . $evaluation->team->id),
                    ]
                );
            }
        }

        return $evaluation->load(['stage', 'team', 'evaluator.user']);
    }

    /**
     * Get evaluation for a given stage with visibility filtering (FR-26, US-028).
     */
    public function getEvaluationForStage(User $user, int $stageId): ?Evaluation
    {
        $stage = Stage::with('team.members')->findOrFail($stageId);
        $team = $stage->team;

        if (!$team) {
            return null;
        }

        $evaluation = Evaluation::with(['stage', 'team', 'evaluator.user'])
            ->where('stage_id', $stageId)
            ->where('team_id', $team->id)
            ->first();

        if (!$evaluation) {
            return null;
        }

        // Check view permissions
        $isMember = $team->members()->where('student_id', $user->id)->whereNull('left_at')->exists();
        $isSupervisor = $user->supervisorProfile && $team->supervisor_id === $user->supervisorProfile->id;
        $isCoordinator = $user->hasRole(UserRoleScope::Coordinator);
        $isAdmin = $user->hasRole(UserRoleScope::Admin);

        if (!$isMember && !$isSupervisor && !$isCoordinator && !$isAdmin) {
            throw new AccessDeniedHttpException('ليس لديك صلاحية للاطلاع على تقييم هذه المرحلة.');
        }

        // FR-26: Team members ONLY see evaluation once approved!
        if ($isMember && !$isSupervisor && !$isCoordinator && !$isAdmin) {
            if (!$evaluation->isApproved()) {
                return null;
            }
        }

        return $evaluation;
    }

    /**
     * Get all evaluations for a team with visibility rules (FR-26).
     *
     * @return Collection<int, Evaluation>
     */
    public function getTeamEvaluations(User $user, int $teamId): Collection
    {
        $team = Team::with('members')->findOrFail($teamId);

        $isMember = $team->members()->where('student_id', $user->id)->whereNull('left_at')->exists();
        $isSupervisor = $user->supervisorProfile && $team->supervisor_id === $user->supervisorProfile->id;
        $isCoordinator = $user->hasRole(UserRoleScope::Coordinator);
        $isAdmin = $user->hasRole(UserRoleScope::Admin);

        if (!$isMember && !$isSupervisor && !$isCoordinator && !$isAdmin) {
            throw new AccessDeniedHttpException('ليس لديك صلاحية للاطلاع على تقييمات هذا الفريق.');
        }

        $query = Evaluation::with(['stage', 'evaluator.user'])
            ->where('team_id', $teamId);

        // FR-26: Students only see approved evaluations
        if ($isMember && !$isSupervisor && !$isCoordinator && !$isAdmin) {
            $query->approved();
        }

        return $query->get();
    }

    /**
     * Enforce FR-24 / Separation of Duties.
     */
    protected function ensureSupervisorCanEvaluate(User $user): void
    {
        if ($user->hasRole(UserRoleScope::Admin)) {
            throw new AccessDeniedHttpException('لا يملك المسؤول صلاحية تقييم المراحل وفقاً لمبدأ فصل السلطات (FR-24, US-073).');
        }

        if ($user->hasRole(UserRoleScope::Coordinator)) {
            throw new AccessDeniedHttpException('لا يملك المنسق صلاحية تقييم المراحل وفقاً لمبدأ فصل السلطات (FR-24, US-075).');
        }

        if ($user->hasRole(UserRoleScope::Student)) {
            throw new AccessDeniedHttpException('لا يُسمح بتقييم الأقران أو تقييم الطلاب للمراحل (FR-25ب, US-098).');
        }

        if (!$user->hasRole(UserRoleScope::Supervisor) || !$user->supervisorProfile) {
            throw new AccessDeniedHttpException('المستخدم ليس مشرفاً أكاديمياً مسجلاً.');
        }
    }
}
