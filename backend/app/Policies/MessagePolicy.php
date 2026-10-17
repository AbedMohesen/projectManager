<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\Message;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * Message Policy (Phase 1.2.1, FR-27, FR-27a, FR-27b, US-029, US-030, US-100).
 * Enforces message sending rules, channel activity checks, and role restrictions.
 */
class MessagePolicy
{
    /**
     * Determine whether the user can view messages of a conversation.
     */
    public function viewAny(User $user, Conversation $conversation): Response
    {
        $roleName = $user->role?->name;

        // FR-27a: Coordinators and Administrators are restricted from viewing conversation messages
        if ($roleName === 'coordinator' || $roleName === 'admin') {
            return Response::deny('FR-27a: Coordinators and Administrators are restricted from viewing conversation content.');
        }

        $team = $conversation->team;
        if (! $team) {
            return Response::deny('Conversation has no associated team.');
        }

        // Active team member
        if ($team->members()->where('student_id', $user->id)->exists()) {
            return Response::allow();
        }

        // Assigned supervisor
        $team->loadMissing('supervisor');
        if ($team->supervisor && (int) $team->supervisor->user_id === (int) $user->id) {
            return Response::allow();
        }

        return Response::deny('You are not authorized to view messages in this conversation.');
    }

    /**
     * Determine whether the user can view a single message.
     */
    public function view(User $user, Message $message): Response
    {
        return $this->viewAny($user, $message->conversation);
    }

    /**
     * Determine whether the user can send a message in the conversation (FR-27, US-029).
     */
    public function create(User $user, Conversation $conversation): Response
    {
        $roleName = $user->role?->name;

        // FR-27a: Coordinator and admin cannot participate in team conversations
        if ($roleName === 'coordinator' || $roleName === 'admin') {
            return Response::deny('FR-27a: Coordinators and Administrators cannot send messages in team conversations.');
        }

        // Check if conversation is archived (FR-27b)
        if ($conversation->isArchived()) {
            return Response::deny('Cannot send messages to an archived conversation.');
        }

        $team = $conversation->team;
        if (! $team) {
            return Response::deny('Conversation has no associated team.');
        }

        // Active team member
        if ($team->members()->where('student_id', $user->id)->exists()) {
            return Response::allow();
        }

        // Assigned supervisor
        $team->loadMissing('supervisor');
        if ($team->supervisor && (int) $team->supervisor->user_id === (int) $user->id) {
            return Response::allow();
        }

        return Response::deny('Only active team members and the team supervisor can send messages.');
    }

    /**
     * Modification of sent messages is disallowed for academic integrity.
     */
    public function update(User $user, Message $message): Response
    {
        return Response::deny('Messages cannot be edited.');
    }

    /**
     * Deletion of messages is disallowed to preserve the audit trail.
     */
    public function delete(User $user, Message $message): Response
    {
        return Response::deny('Messages cannot be deleted.');
    }
}
