<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\AcademicTermSetting
 */
class AcademicTermSettingResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                        => $this->id,
            'academic_term_id'          => $this->academic_term_id,
            'team_size'                 => (int) $this->team_size,
            'registration_opens_at'     => $this->registration_opens_at?->toISOString(),
            'registration_closes_at'    => $this->registration_closes_at?->toISOString(),
            'team_formation_opens_at'   => $this->team_formation_opens_at?->toISOString(),
            'team_formation_closes_at'  => $this->team_formation_closes_at?->toISOString(),
            'created_at'                => $this->created_at?->toISOString(),
            'updated_at'                => $this->updated_at?->toISOString(),
        ];
    }
}
