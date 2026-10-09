<?php

namespace App\Http\Resources;

use App\Enums\TeamInvitationStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TeamInvitationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $statusEnum = TeamInvitationStatus::tryFrom($this->status);

        return [
            'id'                 => $this->id,
            'team_id'            => $this->team_id,
            'invited_student_id' => $this->invited_student_id,
            'invited_by'         => $this->invited_by,
            'status'             => $this->status,
            'status_label'       => $statusEnum ? $statusEnum->label() : $this->status,
            'responded_at'       => $this->responded_at?->toISOString(),
            'created_at'         => $this->created_at?->toISOString(),
            'invited_student'    => new UserResource($this->whenLoaded('invitedStudent')),
            'invited_by_user'    => new UserResource($this->whenLoaded('invitedBy')),
            'team'               => new TeamResource($this->whenLoaded('team')),
        ];
    }
}
