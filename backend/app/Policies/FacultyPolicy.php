<?php

namespace App\Policies;

use App\Enums\UserRoleScope;
use App\Models\Faculty;
use App\Models\User;

/**
 * FacultyPolicy guards actions on faculties.
 * Source: Roles & Permissions Matrix.
 */
class FacultyPolicy
{
    public function viewAny(?User $user): bool
    {
        // Public or authenticated users can view active faculties (e.g. for registration dropdown)
        return true;
    }

    public function view(?User $user, Faculty $faculty): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return $user->hasRole(UserRoleScope::Admin);
    }

    public function update(User $user, Faculty $faculty): bool
    {
        return $user->hasRole(UserRoleScope::Admin);
    }

    public function delete(User $user, Faculty $faculty): bool
    {
        return $user->hasRole(UserRoleScope::Admin);
    }
}
