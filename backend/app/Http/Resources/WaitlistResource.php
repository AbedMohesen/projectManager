<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\Waitlist
 */
class WaitlistResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'student_id'       => $this->student_id,
            'supervisor_id'    => $this->supervisor_id,
            'academic_term_id' => $this->academic_term_id,
            'reason'           => $this->reason,
            'status'           => $this->status->value,
            'status_label'     => $this->status->label(),
            'created_at'       => $this->created_at->toIso8601String(),
            'resolved_at'      => $this->resolved_at?->toIso8601String(),
            'supervisor'       => $this->whenLoaded('supervisor', function () {
                return new SupervisorProfileResource($this->supervisor);
            }),
        ];
    }
}
