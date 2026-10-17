<?php

namespace App\Http\Controllers;

use App\Enums\MeetingStatus;
use App\Http\Requests\MeetingCreateRequest;
use App\Http\Requests\MeetingUpdateRequest;
use App\Http\Resources\MeetingResource;
use App\Models\Meeting;
use App\Models\Team;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Controller managing project team meetings.
 * Source: Database Schema §40, FR-28, FR-28a, FR-28b, FR-28c.
 */
class MeetingController extends Controller
{
    public function __construct(
        protected NotificationService $notificationService
    ) {}

    /**
     * List meetings accessible to the authenticated user.
     * Filterable by team_id, status (upcoming, scheduled, cancelled, completed), from, to.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Meeting::class);

        $user = $request->user();
        $roleName = $user->role?->name;
        $perPage = (int) $request->input('per_page', 20);

        $query = Meeting::query()->with(['team', 'supervisor.user']);

        if ($roleName === 'student') {
            $user->loadMissing('activeTeamMembership');
            $teamId = $user->activeTeamMembership?->team_id;

            if (! $teamId) {
                // If student has no team, check if leader of any team
                $teamId = Team::where('leader_id', $user->id)->value('id');
            }

            if (! $teamId) {
                $emptyPaginator = Meeting::query()->whereRaw('1 = 0')->paginate($perPage);

                return MeetingResource::collection($emptyPaginator);
            }

            $query->where('team_id', $teamId);
        } elseif ($roleName === 'supervisor') {
            $supervisorProfile = $user->supervisorProfile;
            if (! $supervisorProfile) {
                $emptyPaginator = Meeting::query()->whereRaw('1 = 0')->paginate($perPage);

                return MeetingResource::collection($emptyPaginator);
            }

            $query->where('supervisor_id', $supervisorProfile->id);

            if ($request->filled('team_id')) {
                $query->where('team_id', (int) $request->input('team_id'));
            }
        } else {
            // Coordinator or Admin
            if ($request->filled('team_id')) {
                $query->where('team_id', (int) $request->input('team_id'));
            }
            if ($request->filled('supervisor_id')) {
                $query->where('supervisor_id', (int) $request->input('supervisor_id'));
            }
        }

        // Status filters
        $status = $request->input('status');
        if ($status === 'upcoming') {
            $query->where('status', MeetingStatus::Scheduled->value)
                ->where('ends_at', '>=', now())
                ->orderBy('starts_at', 'asc');
        } else {
            if ($status && in_array($status, ['scheduled', 'cancelled', 'completed'], true)) {
                $query->where('status', $status);
            }
            $query->orderBy('starts_at', 'desc');
        }

        if ($request->filled('from')) {
            $query->where('starts_at', '>=', Carbon::parse($request->input('from')));
        }
        if ($request->filled('to')) {
            $query->where('ends_at', '<=', Carbon::parse($request->input('to')));
        }

        $paginator = $query->paginate($perPage);

        return MeetingResource::collection($paginator);
    }

    /**
     * Schedule a new meeting for a team (FR-28, FR-28a, FR-28c).
     * Only the assigned supervisor can schedule meetings (no prior approval required).
     */
    public function store(MeetingCreateRequest $request): JsonResponse
    {
        $user = $request->user();
        $validated = $request->validated();

        $team = Team::findOrFail($validated['team_id']);

        // Authorize supervisor
        $this->authorize('create', [Meeting::class, $team]);

        $supervisorProfile = $user->supervisorProfile;
        if (! $supervisorProfile || (int) $team->supervisor_id !== (int) $supervisorProfile->id) {
            abort(403, 'FR-28: Only the assigned supervisor can schedule meetings for this team.');
        }

        $meeting = Meeting::create([
            'team_id' => $team->id,
            'supervisor_id' => $supervisorProfile->id,
            'title' => $validated['title'],
            'starts_at' => Carbon::parse($validated['starts_at']),
            'ends_at' => Carbon::parse($validated['ends_at']),
            'meeting_url' => $validated['meeting_url'] ?? null,
            'status' => MeetingStatus::Scheduled,
        ]);

        // FR-28a: Team receives instant in-platform notification upon scheduling
        $this->notifyTeamMembers($meeting, 'meeting_scheduled');

        return (new MeetingResource($meeting->load(['team', 'supervisor.user'])))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Get details of a specific meeting.
     */
    public function show(Request $request, Meeting $meeting): MeetingResource
    {
        $this->authorize('view', $meeting);

        return new MeetingResource($meeting->load(['team', 'supervisor.user']));
    }

    /**
     * Update meeting details (FR-28b, FR-28a).
     * Supervisor only can update date/time, title, or meeting URL.
     */
    public function update(MeetingUpdateRequest $request, Meeting $meeting): MeetingResource
    {
        $this->authorize('update', $meeting);

        $validated = $request->validated();

        $attributes = [];
        if (isset($validated['title'])) {
            $attributes['title'] = $validated['title'];
        }
        if (isset($validated['starts_at'])) {
            $attributes['starts_at'] = Carbon::parse($validated['starts_at']);
        }
        if (isset($validated['ends_at'])) {
            $attributes['ends_at'] = Carbon::parse($validated['ends_at']);
        }
        if (array_key_exists('meeting_url', $validated)) {
            $attributes['meeting_url'] = $validated['meeting_url'];
        }

        $meeting->update($attributes);

        // FR-28a: Team receives instant in-platform notification upon update
        $this->notifyTeamMembers($meeting, 'meeting_updated');

        return new MeetingResource($meeting->fresh()->load(['team', 'supervisor.user']));
    }

    /**
     * Cancel a meeting (FR-28b, FR-28a).
     * Sets status = 'cancelled' and cancelled_at = now().
     */
    public function cancel(Request $request, Meeting $meeting): MeetingResource
    {
        $this->authorize('cancel', $meeting);

        if ($meeting->status !== MeetingStatus::Cancelled) {
            $meeting->update([
                'status' => MeetingStatus::Cancelled,
                'cancelled_at' => now(),
            ]);

            // FR-28a: Team receives instant in-platform notification upon cancellation
            $this->notifyTeamMembers($meeting, 'meeting_cancelled');
        }

        return new MeetingResource($meeting->fresh()->load(['team', 'supervisor.user']));
    }

    /**
     * Prohibit direct database deletion (FR-28b).
     */
    public function destroy(Request $request, Meeting $meeting): JsonResponse
    {
        $this->authorize('delete', $meeting);

        return response()->json(['message' => 'Direct database deletion is prohibited.'], 403);
    }

    /**
     * Dispatch in-platform notification to team members.
     * Enforces FR-28a with translation_key and parameters.
     */
    protected function notifyTeamMembers(Meeting $meeting, string $translationKey): void
    {
        $team = $meeting->team()->with('members')->first();
        if (! $team) {
            return;
        }

        $recipientIds = $team->members()->pluck('student_id');
        if ($team->leader_id) {
            $recipientIds = $recipientIds->push($team->leader_id);
        }

        $payload = [
            'meeting_title' => $meeting->title,
            'meeting_time' => Carbon::parse($meeting->starts_at)->toIso8601String(),
            'meeting_id' => $meeting->id,
            'team_name' => $team->name ?? "فريق #{$team->id}",
        ];

        foreach ($recipientIds->unique() as $studentId) {
            $this->notificationService->send((int) $studentId, $translationKey, $payload);
        }
    }
}
