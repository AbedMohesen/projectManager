<?php

namespace App\Policies;

use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\User;

/**
 * AcademicTermPolicy guards actions on academic terms and term settings.
 * Source: Roles & Permissions Matrix.
 */
class AcademicTermPolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    public function view(?User $user, AcademicTerm $term): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return $user->hasRole(UserRoleScope::Admin);
    }

    public function update(User $user, AcademicTerm $term): bool
    {
        return $user->hasRole(UserRoleScope::Admin);
    }

    public function delete(User $user, AcademicTerm $term): bool
    {
        return $user->hasRole(UserRoleScope::Admin);
    }
}
