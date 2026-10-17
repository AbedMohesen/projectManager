<?php

namespace App\Http\Resources;

use App\Models\MeetingMinutes;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Transforms a MeetingMinutes model into API shape.
 *
 * @mixin MeetingMinutes
 */
class MeetingMinutesResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'meeting_id' => $this->meeting_id,
            'author_id' => $this->author_id,
            'content' => $this->content,
            'supervisor_note' => $this->supervisor_note,
            'author' => $this->whenLoaded('author', function () {
                return [
                    'id' => $this->author->id,
                    'name' => $this->author->name,
                    'email' => $this->author->university_email,
                ];
            }),
            'meeting' => $this->whenLoaded('meeting', function () {
                return [
                    'id' => $this->meeting->id,
                    'title' => $this->meeting->title,
                    'starts_at' => $this->meeting->starts_at?->toIso8601String(),
                    'ends_at' => $this->meeting->ends_at?->toIso8601String(),
                    'status' => $this->meeting->status instanceof \BackedEnum ? $this->meeting->status->value : (string) $this->meeting->status,
                ];
            }),
            'created_at' => $this->created_at->toIso8601String(),
            'updated_at' => $this->updated_at->toIso8601String(),
        ];
    }
}
