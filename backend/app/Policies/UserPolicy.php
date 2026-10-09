<?php

namespace App\Policies;

use App\Enums\UserRoleScope;
use App\Models\User;

/**
 * UserPolicy — guards profile viewing and admin-level account management.
 * Source: Roles & Permissions matrix.
 */
class UserPolicy
{
    /**
     * Admin can view any user's full profile.
     * Other users can only view their own profile.
     */
    public function view(User $authUser, User $targetUser): bool
    {
        if ($authUser->hasRole(UserRoleScope::Admin)) {
            return true;
        }

        return $authUser->id === $targetUser->id;
    }

    /**
     * Only admin can update another user's role or status.
     */
    public function update(User $authUser, User $targetUser): bool
    {
        if ($authUser->hasRole(UserRoleScope::Admin)) {
            return true;
        }

        // Users can update their own name/password (not role/status)
        return $authUser->id === $targetUser->id;
    }

    /**
     * Only admin can activate / suspend / disable accounts.
     */
    public function changeStatus(User $authUser, User $targetUser): bool
    {
        // Admin cannot deactivate themselves
        if ($authUser->id === $targetUser->id) {
            return false;
        }

        return $authUser->hasRole(UserRoleScope::Admin);
    }

    /**
     * Only admin can hard-delete a user (soft-delete via deleted_at).
     */
    public function delete(User $authUser, User $targetUser): bool
    {
        if ($authUser->id === $targetUser->id) {
            return false;
        }

        return $authUser->hasRole(UserRoleScope::Admin);
    }
}
