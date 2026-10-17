<?php

namespace App\Http\Controllers;

use App\Http\Requests\ConversationCreateRequest;
use App\Http\Resources\ConversationResource;
use App\Models\Conversation;
use App\Models\Team;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Controller managing team conversation channels.
 * Source: API Contract /conversations, FR-27, FR-27a, FR-27b, US-100.
 */
class ConversationController extends Controller
{
    /**
     * List accessible conversations for current user.
     * Enforces FR-27a / US-100: Coordinators and Admins are restricted with 403 Forbidden.
     */
    public function index(Request $request): AnonymousResourceCollection|JsonResponse
    {
        $user = $request->user();
        $roleName = $user->role?->name;

        // FR-27a / US-100: Coordinator and Admin are strictly forbidden from viewing conversations
        if ($roleName === 'coordinator' || $roleName === 'admin') {
            abort(403, 'FR-27a: Coordinators and Administrators are restricted from viewing conversation content.');
        }

        $perPage = (int) $request->input('per_page', 20);

        if ($roleName === 'student') {
            $user->loadMissing('activeTeamMembership.team');
            $team = $user->activeTeamMembership?->team;

            if (! $team) {
                $emptyPaginator = Conversation::query()->whereRaw('1 = 0')->paginate($perPage);

                return ConversationResource::collection($emptyPaginator);
            }

            // Ensure 1-to-1 conversation exists for this team (FR-27)
            $conversation = Conversation::firstOrCreate(
                ['team_id' => $team->id],
                ['status' => 'active']
            );

            $paginator = Conversation::query()
                ->where('id', $conversation->id)
                ->with(['team.members.student', 'team.supervisor.user', 'latestMessage.sender'])
                ->paginate($perPage);

            return ConversationResource::collection($paginator);
        }

        if ($roleName === 'supervisor') {
            $supervisorProfile = $user->supervisorProfile;
            if (! $supervisorProfile) {
                $emptyPaginator = Conversation::query()->whereRaw('1 = 0')->paginate($perPage);

                return ConversationResource::collection($emptyPaginator);
            }

            // Get all teams under this supervisor
            $teamIds = Team::where('supervisor_id', $supervisorProfile->id)->pluck('id');

            // Ensure conversation exists for each team
            foreach ($teamIds as $tId) {
                Conversation::firstOrCreate(
                    ['team_id' => $tId],
                    ['status' => 'active']
                );
            }

            $paginator = Conversation::query()
                ->whereIn('team_id', $teamIds)
                ->with(['team.members.student', 'team.supervisor.user', 'latestMessage.sender'])
                ->orderBy('created_at', 'desc')
                ->paginate($perPage);

            return ConversationResource::collection($paginator);
        }

        abort(403, 'Access denied.');
    }

    /**
     * Create or retrieve a team conversation channel.
     */
    public function store(ConversationCreateRequest $request): JsonResponse
    {
        $user = $request->user();
        $roleName = $user->role?->name;

        if ($roleName === 'coordinator' || $roleName === 'admin') {
            abort(403, 'FR-27a: Coordinators and Administrators are restricted from viewing conversation content.');
        }

        $team = Team::with(['members', 'supervisor'])->findOrFail($request->input('team_id'));

        // Check if user is member or supervisor of team
        $isMember = $team->members()->where('student_id', $user->id)->exists();
        $isSupervisor = $team->supervisor && (int) $team->supervisor->user_id === (int) $user->id;

        if (! $isMember && ! $isSupervisor) {
            abort(403, 'You are not a member or supervisor of this team.');
        }

        $conversation = Conversation::firstOrCreate(
            ['team_id' => $team->id],
            ['status' => 'active']
        );

        $conversation->load(['team.members.student', 'team.supervisor.user', 'latestMessage.sender']);

        return (new ConversationResource($conversation))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Show a specific conversation channel.
     */
    public function show($id): ConversationResource
    {
        $conversation = Conversation::with([
            'team.members.student',
            'team.supervisor.user',
            'team.leader',
            'latestMessage.sender',
        ])->findOrFail($id);

        $this->authorize('view', $conversation);

        return new ConversationResource($conversation);
    }

    /**
     * Archive conversation channel upon project completion (FR-27b, US-086).
     */
    public function archive($id): JsonResponse
    {
        $conversation = Conversation::with(['team.supervisor'])->findOrFail($id);

        $this->authorize('archive', $conversation);

        $conversation->archive();
        $conversation->load(['team.members.student', 'team.supervisor.user', 'latestMessage.sender']);

        return response()->json([
            'data' => new ConversationResource($conversation),
            'message' => 'تم أرشفة المحادثة بنجاح.',
        ]);
    }
}
