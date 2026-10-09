<?php

namespace App\Policies;

use App\Enums\UserRoleScope;
use App\Models\SupervisorProfile;
use App\Models\User;

/**
 * SupervisorProfilePolicy guards actions on supervisor profiles.
 * Source: Roles & Permissions Matrix §2.3.
 */
class SupervisorProfilePolicy
{
    /**
     * Determine whether the user can view any supervisor profiles.
     */
    public function viewAny(User $user): bool
    {
        // Students, team leaders, coordinators, admins, and supervisors can browse
        return true;
    }

    /**
     * Determine whether the user can view the specific supervisor profile.
     */
    public function view(User $user, SupervisorProfile $profile): bool
    {
        return true;
    }

    /**
     * Determine whether the user can create a supervisor profile.
     */
    public function create(User $user): bool
    {
        if ($user->hasRole(UserRoleScope::Admin) || $user->hasRole(UserRoleScope::Coordinator)) {
            return true;
        }

        // A supervisor can initialize their own profile if they don't have one yet
        if ($user->hasRole(UserRoleScope::Supervisor) && ! $user->supervisorProfile()->exists()) {
            return true;
        }

        return false;
    }

    /**
     * Determine whether the user can update the supervisor profile (bio, acceptance status).
     */
    public function update(User $user, SupervisorProfile $profile): bool
    {
        if ($user->hasRole(UserRoleScope::Admin) || $user->hasRole(UserRoleScope::Coordinator)) {
            return true;
        }

        return $user->hasRole(UserRoleScope::Supervisor) && $user->id === $profile->user_id;
    }

    /**
     * Determine whether the user can set or alter the student capacity.
     * Source: Roles & Permissions matrix (supervisors.setCapacity -> coordinator, admin).
     */
    public function setCapacity(User $user, SupervisorProfile $profile): bool
    {
        return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
    }

    /**
     * Determine whether the user can manage tags on this profile.
     * Source: Roles & Permissions matrix (supervisors.manageTags -> supervisor).
     */
    public function manageTags(User $user, SupervisorProfile $profile): bool
    {
        if ($user->hasRole(UserRoleScope::Admin) || $user->hasRole(UserRoleScope::Coordinator)) {
            return true;
        }

        return $user->hasRole(UserRoleScope::Supervisor) && $user->id === $profile->user_id;
    }

    /**
     * Determine whether the user can view capacity history.
     */
    public function viewCapacityHistory(User $user, SupervisorProfile $profile): bool
    {
        return true;
    }
}
