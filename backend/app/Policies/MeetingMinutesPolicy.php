<?php

namespace App\Policies;

use App\Models\Meeting;
use App\Models\MeetingMinutes;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Meeting Minutes Policy (Phase 1.2.3, FR-29, FR-29a, FR-29b, FR-29c, US-034, US-035, US-036).
 * - FR-29: Only the team leader can write the minutes after the meeting.
 * - FR-29a: Supervisor can view the minutes and add notes.
 * - FR-29b: Minutes are editable only by their author, always.
 * - FR-29c: Content is text-only (no file attachments).
 */
class MeetingMinutesPolicy
{
    /**
     * Determine whether the user can view the meeting minutes.
     */
    public function view(User $user, MeetingMinutes $minutes): Response
    {
        $roleName = $user->role?->name;

        if ($roleName === 'admin' || $roleName === 'coordinator') {
            return Response::allow();
        }

        $minutes->loadMissing(['meeting.team', 'meeting.supervisor']);
        $meeting = $minutes->meeting;

        if (! $meeting) {
            return Response::deny('Meeting record not found.');
        }

        // Supervisor of the meeting
        $supervisorProfileId = $user->supervisorProfile?->id;
        if ($supervisorProfileId && (int) $meeting->supervisor_id === (int) $supervisorProfileId) {
            return Response::allow();
        }

        // Active member or leader of the team
        $team = $meeting->team;
        if ($team) {
            if ((int) $team->leader_id === (int) $user->id) {
                return Response::allow();
            }
            if ($team->members()->where('student_id', $user->id)->exists()) {
                return Response::allow();
            }
        }

        return Response::deny('You are not authorized to view these meeting minutes.');
    }

    /**
     * Determine whether the user can write the meeting minutes (FR-29: Team Leader only).
     */
    public function create(User $user, Meeting $meeting): Response
    {
        $meeting->loadMissing('team');
        $team = $meeting->team;

        if (! $team) {
            return Response::deny('Meeting is not associated with a project team.');
        }

        // FR-29: Team leader only
        if ((int) $team->leader_id !== (int) $user->id) {
            return Response::deny('FR-29: Only the team leader can write the meeting minutes.');
        }

        if ($meeting->minutes()->exists()) {
            return Response::deny('Meeting minutes have already been recorded for this meeting.');
        }

        return Response::allow();
    }

    /**
     * Determine whether the user can edit the minutes (FR-29b: Author only, always).
     */
    public function update(User $user, MeetingMinutes $minutes): Response
    {
        if ((int) $minutes->author_id !== (int) $user->id) {
            return Response::deny('FR-29b: Meeting minutes can only be edited by their author.');
        }

        return Response::allow();
    }

    /**
     * Determine whether the supervisor can add a note to the minutes (FR-29a).
     */
    public function addSupervisorNote(User $user, MeetingMinutes $minutes): Response
    {
        $minutes->loadMissing('meeting');
        $meeting = $minutes->meeting;

        $supervisorProfileId = $user->supervisorProfile?->id;
        if (! $supervisorProfileId || (int) $meeting?->supervisor_id !== (int) $supervisorProfileId) {
            return Response::deny('FR-29a: Only the assigned supervisor can add notes to the meeting minutes.');
        }

        return Response::allow();
    }

    /**
     * Direct deletion is prohibited.
     */
    public function delete(User $user, MeetingMinutes $minutes): Response
    {
        return Response::deny('Direct deletion of meeting minutes is prohibited.');
    }
}
