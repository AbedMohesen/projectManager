<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SupervisorProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                         => $this->id,
            'user_id'                    => $this->user_id,
            'user'                       => new UserResource($this->whenLoaded('user')),
            'capacity'                   => $this->capacity,
            'bio'                        => $this->bio,
            'is_accepting_registrations' => (bool) $this->is_accepting_registrations,
            'tags'                       => TagResource::collection($this->whenLoaded('tags')),
            'created_at'                 => $this->created_at?->toISOString(),
            'updated_at'                 => $this->updated_at?->toISOString(),
        ];
    }
}
