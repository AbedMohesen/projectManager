<?php

namespace App\Policies;

use App\Enums\UserRoleScope;
use App\Models\SupervisorRegistration;
use App\Models\User;

class SupervisorRegistrationPolicy
{
    /**
     * Determine whether the user can register with a supervisor.
     * Only active students can register.
     */
    public function create(User $user): bool
    {
        return $user->hasRole(UserRoleScope::Student);
    }

    /**
     * Determine whether the user can cancel a registration.
     */
    public function delete(User $user, SupervisorRegistration $registration): bool
    {
        if ($user->hasRole(UserRoleScope::Admin) || $user->hasRole(UserRoleScope::Coordinator)) {
            return true;
        }

        return $user->id === $registration->student_id;
    }

    /**
     * Determine whether the user can view registrations.
     */
    public function view(User $user, SupervisorRegistration $registration): bool
    {
        if ($user->hasRole(UserRoleScope::Admin) || $user->hasRole(UserRoleScope::Coordinator)) {
            return true;
        }

        return $user->id === $registration->student_id
            || ($user->supervisorProfile && $user->supervisorProfile->id === $registration->supervisor_id);
    }
}
