<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SupervisorCapacityHistoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                    => $this->id,
            'supervisor_profile_id' => $this->supervisor_profile_id,
            'old_capacity'          => $this->old_capacity,
            'new_capacity'          => $this->new_capacity,
            'changed_by'            => $this->changed_by,
            'changed_by_user'       => new UserResource($this->whenLoaded('changedBy')),
            'created_at'            => $this->created_at?->toISOString(),
        ];
    }
}
