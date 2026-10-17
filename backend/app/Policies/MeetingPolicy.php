<?php

namespace App\Policies;

use App\Enums\MeetingStatus;
use App\Enums\UserRoleScope;
use App\Models\Meeting;
use App\Models\Team;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Meeting Policy (Phase 1.2.2, FR-28, FR-28a, FR-28b, FR-28c).
 * - Supervisor only can schedule meetings (FR-28).
 * - Supervisor only can update date/time or cancel (FR-28b).
 * - Direct database deletion is prohibited (FR-28b).
 * - Team members and supervisor can view meetings.
 */
class MeetingPolicy
{
    /**
     * Determine whether the user can view any meetings.
     */
    public function viewAny(User $user): Response
    {
        return Response::allow();
    }

    /**
     * Determine whether the user can view the meeting.
     */
    public function view(User $user, Meeting $meeting): Response
    {
        $roleName = $user->role?->name;

        if ($roleName === 'admin' || $roleName === 'coordinator') {
            return Response::allow();
        }

        // Check if user is the meeting supervisor
        $userSupervisorProfileId = $user->supervisorProfile?->id;
        if ($userSupervisorProfileId && (int) $meeting->supervisor_id === (int) $userSupervisorProfileId) {
            return Response::allow();
        }

        // Check if user is an active member of the meeting's team
        $meeting->loadMissing('team');
        if ($meeting->team && $meeting->team->members()->where('student_id', $user->id)->exists()) {
            return Response::allow();
        }

        return Response::deny('You are not authorized to view this meeting.');
    }

    /**
     * Determine whether the user can schedule meetings (FR-28: Supervisor only).
     */
    public function create(User $user, ?Team $team = null): Response
    {
        $isSupervisor = $user->hasRole(UserRoleScope::Supervisor) || $user->supervisorProfile()->exists();

        if (! $isSupervisor) {
            return Response::deny('FR-28: Only supervisors can schedule meetings.');
        }

        if ($team) {
            $userSupervisorProfileId = $user->supervisorProfile?->id;
            if (! $userSupervisorProfileId || (int) $team->supervisor_id !== (int) $userSupervisorProfileId) {
                return Response::deny('You can only schedule meetings for teams you supervise.');
            }
        }

        return Response::allow();
    }

    /**
     * Determine whether the supervisor can update the meeting (FR-28b).
     */
    public function update(User $user, Meeting $meeting): Response
    {
        $userSupervisorProfileId = $user->supervisorProfile?->id;
        if (! $userSupervisorProfileId || (int) $meeting->supervisor_id !== (int) $userSupervisorProfileId) {
            return Response::deny('FR-28b: Only the assigned supervisor can update the meeting.');
        }

        if ($meeting->status === MeetingStatus::Cancelled) {
            return Response::deny('FR-28b: Cannot modify a cancelled meeting.');
        }

        return Response::allow();
    }

    /**
     * Determine whether the supervisor can cancel the meeting (FR-28b).
     */
    public function cancel(User $user, Meeting $meeting): Response
    {
        $userSupervisorProfileId = $user->supervisorProfile?->id;
        if (! $userSupervisorProfileId || (int) $meeting->supervisor_id !== (int) $userSupervisorProfileId) {
            return Response::deny('FR-28b: Only the assigned supervisor can cancel the meeting.');
        }

        return Response::allow();
    }

    /**
     * Determine whether the meeting can be deleted.
     * FR-28b: Direct database deletion is strictly prohibited.
     */
    public function delete(User $user, Meeting $meeting): Response
    {
        return Response::deny('FR-28b: Direct database deletion is prohibited. Meetings must be cancelled instead.');
    }
}
