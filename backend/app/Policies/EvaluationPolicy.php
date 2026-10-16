<?php

namespace App\Policies;

use App\Enums\UserRoleScope;
use App\Models\Evaluation;
use App\Models\Stage;
use App\Models\User;

/**
 * Evaluation Policy enforcing FR-24, FR-25b, FR-26 and Separation of Duties.
 */
class EvaluationPolicy
{
    /**
     * Determine whether the user can view the evaluation (FR-26, US-028).
     */
    public function view(User $user, Evaluation $evaluation): bool
    {
        // Admin & Coordinator have oversight
        if ($user->hasRole(UserRoleScope::Admin) || $user->hasRole(UserRoleScope::Coordinator)) {
            return true;
        }

        // Assigned Supervisor can always view
        if ($user->supervisorProfile && $evaluation->team && $evaluation->team->supervisor_id === $user->supervisorProfile->id) {
            return true;
        }

        // Team members can view ONLY if approved
        $isTeamMember = $evaluation->team
            && $evaluation->team->members()->where('student_id', $user->id)->whereNull('left_at')->exists();

        if ($isTeamMember && $evaluation->isApproved()) {
            return true;
        }

        return false;
    }

    /**
     * Determine whether the user can create an evaluation for the stage (FR-24, US-073, US-075, US-098).
     */
    public function create(User $user, Stage $stage): bool
    {
        // Admins and Coordinators are strictly forbidden (US-073, US-075)
        if ($user->hasRole(UserRoleScope::Admin) || $user->hasRole(UserRoleScope::Coordinator)) {
            return false;
        }

        // Students / peers cannot evaluate (FR-25b, US-098)
        if ($user->hasRole(UserRoleScope::Student)) {
            return false;
        }

        // Must be the assigned supervisor of this stage's team
        return $user->hasRole(UserRoleScope::Supervisor)
            && $user->supervisorProfile
            && $stage->team
            && $stage->team->supervisor_id === $user->supervisorProfile->id;
    }

    /**
     * Determine whether the user can update the evaluation (FR-24, US-073).
     */
    public function update(User $user, Evaluation $evaluation): bool
    {
        if ($user->hasRole(UserRoleScope::Admin) || $user->hasRole(UserRoleScope::Coordinator)) {
            return false;
        }

        return $user->hasRole(UserRoleScope::Supervisor)
            && $user->supervisorProfile
            && $evaluation->team
            && $evaluation->team->supervisor_id === $user->supervisorProfile->id;
    }

    /**
     * Determine whether the user can approve the evaluation (FR-24, FR-26).
     */
    public function approve(User $user, Evaluation $evaluation): bool
    {
        return $this->update($user, $evaluation);
    }
}
