<?php

namespace App\Http\Controllers;

use App\Enums\UserRoleScope;
use App\Exceptions\AlreadyInTeamException;
use App\Exceptions\DifferentSupervisorException;
use App\Exceptions\TeamFullException;
use App\Exceptions\TeamLockedException;
use App\Services\TeamService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use InvalidArgumentException;

class CoordinatorTeamController extends Controller
{
    public function __construct(
        protected TeamService $teamService
    ) {}

    /**
     * List all teams with filters for the coordinator dashboard.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasRole(UserRoleScope::Supervisor)) {
            $filters = $request->only(['status', 'term_id', 'search']);
            $filters['supervisor_id'] = $user->supervisorProfile?->id;
        } else {
            Gate::authorize('bulkLockSupervisorTeams');
            $filters = $request->only(['status', 'supervisor_id', 'term_id', 'search']);
        }

        $teams = $this->teamService->getAllTeamsForCoordinator($filters);

        return response()->json([
            'data' => $teams,
        ]);
    }

    /**
     * Exceptionally unlock a team (FR-17أ, US-017).
     */
    public function unlock(Request $request, int $id): JsonResponse
    {
        Gate::authorize('unlockTeam');

        $validated = $request->validate([
            'reason' => 'nullable|string|max:500',
        ]);

        try {
            $team = $this->teamService->unlockTeam(
                $request->user(),
                $id,
                $validated['reason'] ?? null
            );

            return response()->json([
                'message' => 'تم فك قفل الفريق بنجاح كإجراء استثنائي.',
                'data'    => $team,
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Bulk lock all eligible forming teams of a supervisor (FR-17ج, US-019).
     */
    public function bulkLock(Request $request): JsonResponse
    {
        Gate::authorize('bulkLockSupervisorTeams');

        $validated = $request->validate([
            'supervisor_id' => 'required|integer|exists:supervisor_profiles,id',
        ]);

        try {
            $result = $this->teamService->bulkLockSupervisorTeams(
                $request->user(),
                (int) $validated['supervisor_id']
            );

            return response()->json([
                'message' => "تم قفل {$result['locked_count']} فرق بنجاح للمشرف المحدد.",
                'data'    => $result,
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Transfer team to another supervisor (FR-17, US-018).
     */
    public function transfer(Request $request, int $id): JsonResponse
    {
        Gate::authorize('transferTeam');

        $validated = $request->validate([
            'new_supervisor_id' => 'required|integer|exists:supervisor_profiles,id',
            'reason'            => 'nullable|string|max:500',
        ]);

        try {
            $team = $this->teamService->transferTeam(
                $request->user(),
                $id,
                (int) $validated['new_supervisor_id'],
                $validated['reason'] ?? null
            );

            return response()->json([
                'message' => 'تم نقل الفريق للمشرف الجديد بنجاح مع تحديث سجلات الأعضاء.',
                'data'    => $team,
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * List all incomplete lock requests.
     */
    public function incompleteLocks(Request $request): JsonResponse
    {
        Gate::authorize('approveTeamLock');

        $requests = $this->teamService->getIncompleteLockRequests(
            $request->query('status')
        );

        return response()->json([
            'data' => $requests,
        ]);
    }

    /**
     * Approve an incomplete lock request (FR-16أ, US-013, BR-11).
     */
    public function approveIncompleteLock(Request $request, int $id): JsonResponse
    {
        Gate::authorize('approveTeamLock');

        $validated = $request->validate([
            'notes' => 'nullable|string|max:500',
        ]);

        try {
            $team = $this->teamService->approveIncompleteLock(
                $request->user(),
                $id,
                $validated['notes'] ?? null
            );

            return response()->json([
                'message' => 'تمت الموافقة على قفل الفريق الناقص بنجاح.',
                'data'    => $team,
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Reject an incomplete lock request (US-013, US-067, BR-11).
     */
    public function rejectIncompleteLock(Request $request, int $id): JsonResponse
    {
        Gate::authorize('approveTeamLock');

        $validated = $request->validate([
            'notes' => 'nullable|string|max:500',
        ]);

        try {
            $incompleteRequest = $this->teamService->rejectIncompleteLock(
                $request->user(),
                $id,
                $validated['notes'] ?? null
            );

            return response()->json([
                'message' => 'تم رفض طلب القفل الناقص. يبقى الطلاب معلّقين بدون توزيع تلقائي وفق قاعدة BR-11.',
                'data'    => $incompleteRequest,
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Get unassigned students grouped by supervisor (FR-15, US-015, US-016, BR-11).
     */
    public function unassignedStudents(Request $request): JsonResponse
    {
        Gate::authorize('manualAssignStudent');

        $groups = $this->teamService->getUnassignedStudents(
            $request->query('term_id') ? (int) $request->query('term_id') : null
        );

        return response()->json([
            'data' => $groups,
        ]);
    }

    /**
     * Manually assign an unassigned student to a team (FR-15, US-014).
     */
    public function assignStudent(Request $request, int $id): JsonResponse
    {
        Gate::authorize('manualAssignStudent');

        $validated = $request->validate([
            'student_id' => 'required|integer|exists:users,id',
        ]);

        try {
            $member = $this->teamService->manualAssignStudent(
                $request->user(),
                $id,
                (int) $validated['student_id']
            );

            return response()->json([
                'message' => 'تم تعيين الطالب للفريق بنجاح يدوياً وفق قاعدة BR-01.',
                'data'    => $member,
            ]);
        } catch (DifferentSupervisorException|TeamFullException|AlreadyInTeamException|TeamLockedException|InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}
