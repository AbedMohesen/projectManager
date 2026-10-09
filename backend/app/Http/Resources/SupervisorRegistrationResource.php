<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin \App\Models\SupervisorRegistration
 */
class SupervisorRegistrationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'student_id'       => $this->student_id,
            'supervisor_id'    => $this->supervisor_id,
            'academic_term_id' => $this->academic_term_id,
            'status'           => $this->status->value,
            'status_label'     => $this->status->label(),
            'registered_at'    => $this->registered_at->toIso8601String(),
            'cancelled_at'     => $this->cancelled_at?->toIso8601String(),
            'created_at'       => $this->created_at->toIso8601String(),
            'supervisor'       => $this->whenLoaded('supervisor', function () {
                return new SupervisorProfileResource($this->supervisor);
            }),
            'student'          => $this->whenLoaded('student', function () {
                return new UserResource($this->student);
            }),
            'academic_term'    => $this->whenLoaded('academicTerm', function () {
                return new AcademicTermResource($this->academicTerm);
            }),
        ];
    }
}
