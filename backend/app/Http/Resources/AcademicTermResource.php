<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\AcademicTerm
 */
class AcademicTermResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'         => $this->id,
            'name'       => $this->name,
            'starts_at'  => $this->starts_at?->toISOString(),
            'ends_at'    => $this->ends_at?->toISOString(),
            'is_active'  => (bool) $this->is_active,
            'settings'   => new AcademicTermSettingResource($this->whenLoaded('settings')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
