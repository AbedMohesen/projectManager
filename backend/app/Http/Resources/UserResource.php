<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Transforms a User model into the API response shape.
 * All nullable fields are explicitly passed (null where applicable)
 * to match the OpenAPI contract and fix the nullable discrepancy
 * noted in ملاحظات.txt.
 *
 * @mixin \App\Models\User
 */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'               => $this->id,
            'name'             => $this->name,
            'university_email' => $this->university_email,
            'university_id'    => $this->university_id,    // nullable
            'role'             => [
                'id'           => $this->role->id,
                'name'         => $this->role->name,
                'display_name' => $this->role->display_name,
            ],
            'faculty_id'       => $this->faculty_id,
            'department_id'    => $this->department_id,    // nullable
            'supervisor_profile_id' => $this->when(
                $this->role?->name === 'supervisor',
                fn () => $this->supervisorProfile?->id
            ),
            'status'           => $this->status->value,
            'email_verified_at'=> $this->email_verified_at?->toIso8601String(), // nullable
            'last_login_at'    => $this->last_login_at?->toIso8601String(),     // nullable
            'created_at'       => $this->created_at->toIso8601String(),
            'updated_at'       => $this->updated_at->toIso8601String(),
        ];
    }
}
