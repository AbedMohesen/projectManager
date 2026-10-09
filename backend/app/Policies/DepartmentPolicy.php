<?php

namespace App\Policies;

use App\Enums\UserRoleScope;
use App\Models\Department;
use App\Models\User;

/**
 * DepartmentPolicy guards actions on departments.
 * Source: Roles & Permissions Matrix.
 */
class DepartmentPolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, Department $department): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return $user->hasRole(UserRoleScope::Admin);
    }

    public function update(User $user, Department $department): bool
    {
        return $user->hasRole(UserRoleScope::Admin);
    }

    public function delete(User $user, Department $department): bool
    {
        return $user->hasRole(UserRoleScope::Admin);
    }
}
