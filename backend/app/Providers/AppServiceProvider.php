<?php

namespace App\Providers;

use App\Enums\UserRoleScope;
use App\Models\Conversation;
use App\Models\Meeting;
use App\Models\MeetingMinutes;
use App\Models\Message;
use App\Models\User;
use App\Policies\ConversationPolicy;
use App\Policies\MeetingMinutesPolicy;
use App\Policies\MeetingPolicy;
use App\Policies\MessagePolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     * Registers Gates for complex multi-entity operations (Roles & Permissions §2.5).
     */
    public function boot(): void
    {
        Gate::define('approveTeamLock', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('unlockTeam', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('bulkLockSupervisorTeams', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('transferTeam', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('manualAssignStudent', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('requestIncompleteLock', function (User $user) {
            return $user->hasRole(UserRoleScope::Supervisor) || $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('manageStageTemplates', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('extendStageDeadline', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('modifyTemplateAfterTeamLock', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('viewReports', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('exportGrades', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('exportFinalLists', function (User $user) {
            return $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);
        });

        Gate::define('exportAudit', function (User $user) {
            return $user->hasRole(UserRoleScope::Admin);
        });

        Gate::policy(Conversation::class, ConversationPolicy::class);
        Gate::policy(Message::class, MessagePolicy::class);
        Gate::policy(Meeting::class, MeetingPolicy::class);
        Gate::policy(MeetingMinutes::class, MeetingMinutesPolicy::class);
    }
}
