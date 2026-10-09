<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TeamMemberResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'team_id'    => $this->team_id,
            'student_id' => $this->student_id,
            'joined_at'  => $this->joined_at?->toISOString(),
            'left_at'    => $this->left_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'student'    => new UserResource($this->whenLoaded('student')),
        ];
    }
}
