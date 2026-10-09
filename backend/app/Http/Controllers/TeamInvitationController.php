<?php

namespace App\Http\Controllers;

use App\Exceptions\AlreadyInTeamException;
use App\Exceptions\DifferentSupervisorException;
use App\Exceptions\NotTeamLeaderException;
use App\Exceptions\TeamFullException;
use App\Exceptions\TeamLockedException;
use App\Http\Requests\InviteMemberRequest;
use App\Http\Resources\TeamInvitationResource;
use App\Http\Resources\TeamMemberResource;
use App\Models\TeamInvitation;
use App\Services\TeamService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class TeamInvitationController extends Controller
{
    public function __construct(
        protected TeamService $teamService
    ) {}

    /**
     * Get invitations received by the authenticated student.
     */
    public function getMyInvitations(Request $request): JsonResponse
    {
        $invitations = TeamInvitation::with([
            'team.leader',
            'team.supervisor.user',
            'invitedBy',
        ])
            ->where('invited_student_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => TeamInvitationResource::collection($invitations),
        ]);
    }

    /**
     * Send an invitation from a team leader to a student (FR-12, US-007).
     */
    public function invite(InviteMemberRequest $request, int $teamId): JsonResponse
    {
        try {
            $invitation = $this->teamService->sendInvitation(
                $request->user(),
                $teamId,
                $request->integer('invited_student_id')
            );

            return response()->json([
                'message' => 'تم إرسال الدعوة إلى الطالب بنجاح.',
                'data'    => new TeamInvitationResource($invitation),
            ], 201);
        } catch (NotTeamLeaderException $e) {
            return response()->json(['message' => $e->getMessage()], 403);
        } catch (TeamLockedException|TeamFullException|AlreadyInTeamException|DifferentSupervisorException|InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Student accepts a team invitation (FR-13, US-008).
     */
    public function accept(Request $request, int $id): JsonResponse
    {
        try {
            $member = $this->teamService->acceptInvitation($request->user(), $id);

            return response()->json([
                'message' => 'تم قبول الدعوة والانضمام للفريق بنجاح.',
                'data'    => new TeamMemberResource($member),
            ]);
        } catch (TeamLockedException|TeamFullException|AlreadyInTeamException|InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Student rejects a team invitation (FR-13, US-009).
     */
    public function reject(Request $request, int $id): JsonResponse
    {
        try {
            $invitation = $this->teamService->rejectInvitation($request->user(), $id);

            return response()->json([
                'message' => 'تم رفض الدعوة.',
                'data'    => new TeamInvitationResource($invitation),
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Team leader cancels a pending invitation.
     */
    public function cancel(Request $request, int $id): JsonResponse
    {
        try {
            $invitation = $this->teamService->cancelInvitation($request->user(), $id);

            return response()->json([
                'message' => 'تم إلغاء الدعوة بنجاح.',
                'data'    => new TeamInvitationResource($invitation),
            ]);
        } catch (NotTeamLeaderException $e) {
            return response()->json(['message' => $e->getMessage()], 403);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}
