<?php

namespace App\Policies;

use App\Enums\UserRoleScope;
use App\Models\Tag;
use App\Models\User;

/**
 * TagPolicy guards actions on domain tags.
 * Source: Roles & Permissions Matrix.
 */
class TagPolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, Tag $tag): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        // Supervisors, coordinators, and admins can create new domain tags
        return $user->hasRole(UserRoleScope::Supervisor)
            || $user->hasRole(UserRoleScope::Coordinator)
            || $user->hasRole(UserRoleScope::Admin);
    }

    public function delete(User $user, Tag $tag): bool
    {
        return $user->hasRole(UserRoleScope::Admin) || $user->hasRole(UserRoleScope::Coordinator);
    }
}
