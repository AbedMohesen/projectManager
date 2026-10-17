<?php

namespace App\Http\Controllers;

use App\Http\Requests\MeetingMinutesCreateRequest;
use App\Http\Requests\MeetingMinutesSupervisorNoteRequest;
use App\Http\Requests\MeetingMinutesUpdateRequest;
use App\Http\Resources\MeetingMinutesResource;
use App\Models\Meeting;
use App\Models\MeetingMinutes;
use App\Services\AuditLogService;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Controller managing meeting minutes (Phase 1.2.3, FR-29, FR-29a, FR-29b, FR-29c, US-034, US-035, US-036).
 */
class MeetingMinutesController extends Controller
{
    public function __construct(
        protected NotificationService $notificationService
    ) {}

    /**
     * Get meeting minutes by meeting ID.
     */
    public function showByMeeting(Request $request, Meeting $meeting): JsonResponse
    {
        $minutes = $meeting->minutes()->with(['author', 'meeting.team', 'meeting.supervisor.user'])->first();

        if (! $minutes) {
            return response()->json([
                'data' => null,
            ], 200);
        }

        $this->authorize('view', $minutes);

        return response()->json([
            'data' => new MeetingMinutesResource($minutes),
        ]);
    }

    /**
     * Get specific meeting minutes by ID.
     */
    public function show(Request $request, MeetingMinutes $minute): JsonResponse
    {
        $this->authorize('view', $minute);

        return response()->json([
            'data' => new MeetingMinutesResource($minute->load(['author', 'meeting.team', 'meeting.supervisor.user'])),
        ]);
    }

    /**
     * Team leader writes meeting minutes (FR-29, FR-29c).
     * Strictly text-only, written by team leader only.
     */
    public function store(MeetingMinutesCreateRequest $request, Meeting $meeting): JsonResponse
    {
        $this->authorize('create', [MeetingMinutes::class, $meeting]);

        if ($meeting->minutes()->exists()) {
            abort(409, 'Meeting minutes already exist for this meeting.');
        }

        $user = $request->user();
        $validated = $request->validated();

        $minute = MeetingMinutes::create([
            'meeting_id' => $meeting->id,
            'author_id' => $user->id,
            'content' => $validated['content'],
        ]);

        // FR-29b / FR-40: Audit log recording
        AuditLogService::log(
            actorId: $user->id,
            action: 'meeting_minutes_created',
            entityType: 'meeting_minutes',
            entityId: $minute->id,
            oldValue: null,
            newValue: ['content' => $minute->content]
        );

        // Notify supervisor
        $meeting->loadMissing('supervisor');
        if ($meeting->supervisor?->user_id) {
            $this->notificationService->send(
                $meeting->supervisor->user_id,
                'meeting_minutes_published',
                [
                    'meeting_title' => $meeting->title,
                    'meeting_id' => $meeting->id,
                    'minute_id' => $minute->id,
                ]
            );
        }

        return (new MeetingMinutesResource($minute->load(['author', 'meeting.team', 'meeting.supervisor.user'])))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Edit meeting minutes (FR-29b).
     * Editable only by the author, always. Every change is logged in audit_logs.
     */
    public function update(MeetingMinutesUpdateRequest $request, MeetingMinutes $minute): JsonResponse
    {
        $this->authorize('update', $minute);

        $oldContent = $minute->content;
        $validated = $request->validated();

        $minute->update([
            'content' => $validated['content'],
        ]);

        // FR-29b: Log change in audit_logs
        AuditLogService::log(
            actorId: $request->user()->id,
            action: 'meeting_minutes_updated',
            entityType: 'meeting_minutes',
            entityId: $minute->id,
            oldValue: ['content' => $oldContent],
            newValue: ['content' => $minute->content]
        );

        return response()->json([
            'data' => new MeetingMinutesResource($minute->fresh()->load(['author', 'meeting.team', 'meeting.supervisor.user'])),
        ]);
    }

    /**
     * Supervisor adds note to minutes (FR-29a, US-036).
     */
    public function addSupervisorNote(MeetingMinutesSupervisorNoteRequest $request, MeetingMinutes $minute): JsonResponse
    {
        $this->authorize('addSupervisorNote', $minute);

        $oldNote = $minute->supervisor_note;
        $validated = $request->validated();

        $minute->update([
            'supervisor_note' => $validated['supervisor_note'],
        ]);

        // FR-40: Log note in audit_logs
        AuditLogService::log(
            actorId: $request->user()->id,
            action: 'meeting_minutes_supervisor_note_added',
            entityType: 'meeting_minutes',
            entityId: $minute->id,
            oldValue: ['supervisor_note' => $oldNote],
            newValue: ['supervisor_note' => $minute->supervisor_note]
        );

        // Notify author of supervisor's note
        $minute->loadMissing('meeting');
        $this->notificationService->send(
            $minute->author_id,
            'meeting_minutes_published',
            [
                'meeting_title' => $minute->meeting?->title ?? 'الاجتماع',
                'meeting_id' => $minute->meeting_id,
                'minute_id' => $minute->id,
            ]
        );

        return response()->json([
            'data' => new MeetingMinutesResource($minute->fresh()->load(['author', 'meeting.team', 'meeting.supervisor.user'])),
        ]);
    }
}
