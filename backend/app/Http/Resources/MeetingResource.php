<?php

namespace App\Http\Resources;

use App\Enums\MeetingStatus;
use App\Models\Meeting;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Transforms a Meeting model into API Contract shape.
 * OpenAPI contract: /meetings
 *
 * @mixin Meeting
 */
class MeetingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'team_id' => $this->team_id,
            'supervisor_id' => $this->supervisor_id,
            'title' => $this->title,
            'starts_at' => $this->starts_at?->toIso8601String(),
            'ends_at' => $this->ends_at?->toIso8601String(),
            'meeting_url' => $this->meeting_url,
            'status' => $this->status instanceof \BackedEnum ? $this->status->value : (string) $this->status,
            'status_label' => $this->status instanceof MeetingStatus ? $this->status->label() : null,
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'is_cancelled' => $this->isCancelled(),
            'is_scheduled' => $this->isScheduled(),
            'is_completed' => $this->isCompleted(),
            'team' => $this->whenLoaded('team', function () {
                return [
                    'id' => $this->team->id,
                    'name' => $this->team->name,
                    'status' => $this->team->status,
                    'supervisor_id' => $this->team->supervisor_id,
                    'leader_id' => $this->team->leader_id,
                ];
            }),
            'supervisor' => $this->whenLoaded('supervisor', function () {
                return [
                    'id' => $this->supervisor->id,
                    'user_id' => $this->supervisor->user_id,
                    'name' => $this->supervisor->user?->name,
                    'email' => $this->supervisor->user?->email,
                ];
            }),
            'has_minutes' => $this->relationLoaded('minutes') ? $this->minutes !== null : null,
            'minutes' => $this->whenLoaded('minutes', function () {
                return $this->minutes ? new MeetingMinutesResource($this->minutes) : null;
            }),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
