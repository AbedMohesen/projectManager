<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Conversation Policy (Phase 1.2.1, FR-27, FR-27a, FR-27b, US-100).
 * Strictly restricts access to team members and team supervisor.
 * Coordinators and Administrators are strictly prohibited from viewing conversation content (FR-27a).
 */
class ConversationPolicy
{
    /**
     * Determine whether the user can view any conversations.
     */
    public function viewAny(User $user): Response
    {
        $roleName = $user->role?->name;

        // FR-27a / US-100: Coordinators and Administrators cannot view conversation content
        if ($roleName === 'coordinator' || $roleName === 'admin') {
            return Response::deny('FR-27a: Coordinators and Administrators are restricted from viewing conversation content.');
        }

        return Response::allow();
    }

    /**
     * Determine whether the user can view the specific conversation.
     */
    public function view(User $user, Conversation $conversation): Response
    {
        $roleName = $user->role?->name;

        // FR-27a / US-100: Coordinator and Admin are blocked
        if ($roleName === 'coordinator' || $roleName === 'admin') {
            return Response::deny('FR-27a: Coordinators and Administrators are restricted from viewing conversation content.');
        }

        $team = $conversation->team;
        if (! $team) {
            return Response::deny('Conversation has no associated team.');
        }

        // Active team member
        $isMember = $team->members()->where('student_id', $user->id)->exists();
        if ($isMember) {
            return Response::allow();
        }

        // Assigned supervisor of this team
        $team->loadMissing('supervisor');
        if ($team->supervisor && (int) $team->supervisor->user_id === (int) $user->id) {
            return Response::allow();
        }

        return Response::deny('You are not authorized to access this team conversation.');
    }

    /**
     * Determine whether the user can create a conversation.
     */
    public function create(User $user): Response
    {
        $roleName = $user->role?->name;

        if ($roleName === 'coordinator' || $roleName === 'admin') {
            return Response::deny('FR-27a: Coordinators and Administrators cannot create team conversations.');
        }

        return Response::allow();
    }

    /**
     * Determine whether the supervisor can archive the conversation (FR-27b, US-086).
     */
    public function archive(User $user, Conversation $conversation): Response
    {
        $team = $conversation->team;
        if (! $team) {
            return Response::deny('Conversation has no associated team.');
        }

        $team->loadMissing('supervisor');
        if ($team->supervisor && (int) $team->supervisor->user_id === (int) $user->id) {
            return Response::allow();
        }

        return Response::deny('Only the assigned supervisor can archive this team conversation.');
    }

    /**
     * General updates are not permitted; archive action is used.
     */
    public function update(User $user, Conversation $conversation): Response
    {
        return Response::deny('Conversations cannot be arbitrarily updated.');
    }

    /**
     * Deletions are forbidden to preserve the permanent academic audit log.
     */
    public function delete(User $user, Conversation $conversation): Response
    {
        return Response::deny('Conversations cannot be deleted.');
    }
}
