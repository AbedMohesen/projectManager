<?php

namespace App\Http\Controllers;

use App\Exceptions\AlreadyInTeamException;
use App\Exceptions\NotRegisteredWithSupervisorException;
use App\Exceptions\NotTeamLeaderException;
use App\Exceptions\TeamLockedException;
use App\Http\Requests\CreateTeamRequest;
use App\Http\Resources\TeamResource;
use App\Http\Resources\UserResource;
use App\Models\Team;
use App\Services\TeamService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use InvalidArgumentException;

class TeamController extends Controller
{
    public function __construct(
        protected TeamService $teamService
    ) {}

    /**
     * Get the active team for the authenticated student.
     */
    public function getMyTeam(Request $request): JsonResponse
    {
        $user = $request->user();
        $team = $this->teamService->getMyTeam($user);

        return response()->json([
            'data' => $team ? new TeamResource($team) : null,
        ]);
    }

    /**
     * Create a new team (apply for leadership - FR-11, US-006).
     */
    public function store(CreateTeamRequest $request): JsonResponse
    {
        try {
            $team = $this->teamService->createTeam($request->user(), $request->input('name'));

            return response()->json([
                'message' => 'تم إنشاء الفريق وتعيينك قائداً بنجاح.',
                'data' => new TeamResource($team),
            ], 201);
        } catch (NotRegisteredWithSupervisorException|AlreadyInTeamException $e) {
            return response()->json([
                'message' => $e->getMessage(),
            ], 422);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'حدث خطأ أثناء إنشاء الفريق: '.$e->getMessage(),
            ], 500);
        }
    }

    /**
     * View team details.
     */
    public function show(int $id): JsonResponse
    {
        $team = Team::with([
            'leader',
            'supervisor.user',
            'academicTerm',
            'members.student',
            'pendingInvitations.invitedStudent',
        ])->findOrFail($id);

        return response()->json([
            'data' => new TeamResource($team),
        ]);
    }

    /**
     * List students registered with the same supervisor who can be invited to this team.
     */
    public function getAvailableStudents(Request $request, int $id): JsonResponse
    {
        $team = Team::findOrFail($id);

        // Only team leader can view available students to invite
        if ($team->leader_id !== $request->user()->id && $request->user()->role?->name !== 'admin') {
            return response()->json([
                'message' => 'هذا الإجراء متاح لقائد الفريق فقط.',
            ], 403);
        }

        $availableStudents = $this->teamService->getAvailableStudentsForTeam($team);

        return response()->json([
            'data' => UserResource::collection($availableStudents),
        ]);
    }

    /**
     * Leader removes a member from the team.
     */
    public function removeMember(Request $request, int $teamId, int $studentId): JsonResponse
    {
        try {
            $this->teamService->removeMember($request->user(), $teamId, $studentId);

            return response()->json([
                'message' => 'تم استبعاد العضو من الفريق بنجاح.',
            ]);
        } catch (NotTeamLeaderException $e) {
            return response()->json(['message' => $e->getMessage()], 403);
        } catch (TeamLockedException|InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Member leaves the team.
     */
    public function leave(Request $request, int $teamId): JsonResponse
    {
        try {
            $this->teamService->leaveTeam($request->user(), $teamId);

            return response()->json([
                'message' => 'تمت مغادرة الفريق بنجاح.',
            ]);
        } catch (TeamLockedException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Supervisor requests incomplete lock for a team (FR-16أ, US-012).
     */
    public function requestIncompleteLock(Request $request, int $id): JsonResponse
    {
        Gate::authorize('requestIncompleteLock');

        $validated = $request->validate([
            'reason' => 'nullable|string|max:500',
        ]);

        try {
            $lockRequest = $this->teamService->requestIncompleteLock(
                $request->user(),
                $id,
                $validated['reason'] ?? null
            );

            return response()->json([
                'message' => 'تم إرسال طلب قفل الفريق الناقص بنجاح للمنسق للمراجعة.',
                'data' => $lockRequest,
            ]);
        } catch (TeamLockedException|InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}
