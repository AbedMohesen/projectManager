<?php

namespace App\Http\Resources;

use App\Models\Conversation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Transforms a Conversation model into API Contract shape.
 * OpenAPI contract: /conversations
 *
 * @mixin Conversation
 */
class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'team_id' => $this->team_id,
            'status' => $this->status,
            'archived_at' => $this->archived_at?->toIso8601String(),
            'is_archived' => $this->isArchived(),
            'team' => $this->whenLoaded('team', function () {
                return [
                    'id' => $this->team->id,
                    'name' => $this->team->name,
                    'status' => $this->team->status,
                    'supervisor_id' => $this->team->supervisor_id,
                    'leader_id' => $this->team->leader_id,
                    'members_count' => $this->team->members->count(),
                    'supervisor' => $this->team->supervisor ? [
                        'id' => $this->team->supervisor->id,
                        'name' => $this->team->supervisor->user?->name,
                    ] : null,
                ];
            }),
            'latest_message' => $this->whenLoaded('latestMessage', function () {
                return $this->latestMessage ? [
                    'id' => $this->latestMessage->id,
                    'sender_id' => $this->latestMessage->sender_id,
                    'sender_name' => $this->latestMessage->sender?->name,
                    'body' => $this->latestMessage->body,
                    'created_at' => $this->latestMessage->created_at?->toIso8601String(),
                ] : null;
            }),
            'created_at' => $this->created_at->toIso8601String(),
            'updated_at' => $this->updated_at->toIso8601String(),
        ];
    }
}
