<?php

namespace App\Policies;

use App\Models\Notification;
use App\Models\User;

/**
 * Notification Policy (Phase 1.1.5, FR-32, Roles_Permissions §2.3).
 * Restricts access so users may only view, mark read, or manage their own notifications.
 */
class NotificationPolicy
{
    /**
     * Determine whether the user can view any notifications.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Determine whether the user can view the specific notification.
     */
    public function view(User $user, Notification $notification): bool
    {
        return (int) $user->id === (int) $notification->user_id;
    }

    /**
     * Determine whether the user can update (mark as read) the notification.
     */
    public function update(User $user, Notification $notification): bool
    {
        return (int) $user->id === (int) $notification->user_id;
    }

    /**
     * Determine whether the user can delete the notification.
     */
    public function delete(User $user, Notification $notification): bool
    {
        return (int) $user->id === (int) $notification->user_id;
    }
}
