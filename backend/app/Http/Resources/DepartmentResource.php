<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Department
 */
class DepartmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'faculty_id'  => $this->faculty_id,
            'name'        => $this->name,
            'code'        => $this->code,
            'is_active'   => (bool) $this->is_active,
            'faculty'     => new FacultyResource($this->whenLoaded('faculty')),
            'created_at'  => $this->created_at?->toISOString(),
            'updated_at'  => $this->updated_at?->toISOString(),
        ];
    }
}
